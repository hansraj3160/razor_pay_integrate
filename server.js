// server.js

// Load environment variables from .env file
require('dotenv').config(); 

const express = require('express');
const Razorpay = require('razorpay');
const cors = require('cors');
const bodyParser = require('body-parser');
const crypto = require('crypto');

const app = express();
const PORT = 5000;

// Middleware
app.use(cors());
app.use(bodyParser.json());

// Initialize Razorpay instance
const razorpayInstance = new Razorpay({
    key_id:process.env.RAZORPAY_KEY_ID ,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
});

// console.log("Checking keys loaded from .env:");
// console.log("Key ID:", process.env.RAZORPAY_KEY_ID);
// console.log("Key Secret:", process.env.RAZORPAY_KEY_SECRET ? "Loaded (hidden)" : "MISSING!");
// ---
// 1. Endpoint to CREATE AN ORDER (Using async/await)
app.post('/create-order', async (req, res) => { // Added async
    const { amount, currency, receipt } = req.body;

    const options = {
        amount: amount * 100, // Amount in the smallest currency unit (paise for INR)
        currency: currency,
        receipt: receipt,
    };

    try {
        const order = await razorpayInstance.orders.create(options); // Added await
        console.log("Order created successfully:", order);
        res.json(order); // Send the order details back to the frontend
    } catch (error) {
        console.error("Error creating order:", error);
        return res.status(500).json({ message: "Something went wrong" });
    }
});

// 2. Endpoint to VERIFY THE PAYMENT
app.post('/verify-payment', (req, res) => {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
// The signature is created using your key secret, so it's a secure way to verify
    const generated_signature = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET) // <-- THE FIX
        .update(razorpay_order_id + "|" + razorpay_payment_id)
        .digest('hex');
    if (generated_signature === razorpay_signature) {
        console.log("✅ Payment verification successful!");
        // In a real app, you would save payment details to your database here
        res.json({ status: 'success', orderId: razorpay_order_id });
    } else {
        console.log("❌ Payment verification failed!");
        res.status(400).json({ status: 'failure' });
    }
});

// Start the server
app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});