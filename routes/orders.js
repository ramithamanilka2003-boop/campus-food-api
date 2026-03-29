const express = require('express');
const Order = require('../models/Order');
const MenuItem = require('../models/MenuItem');
const router = express.Router();

async function calculateTotalPrice(items) {
    let total = 0;
    for (let item of items) {
        const menuObj = await MenuItem.findById(item.menuItem);
        if (!menuObj) throw new Error(`Invalid menu item ID: ${item.menuItem}`);
        total += menuObj.price * item.quantity;
    }
    return total;
}

router.post('/', async (req, res) => {
    try {
        const { student, items } = req.body;
        if (!student || !items || items.length === 0) throw new Error("Invalid student or items");
        
        const totalPrice = await calculateTotalPrice(items);
        const order = new Order({ student, items, totalPrice });
        await order.save();
        
        const populatedOrder = await Order.findById(order._id).populate('student').populate('items.menuItem');
        res.status(201).json(populatedOrder);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

router.get('/', async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;

        const orders = await Order.find().sort({ createdAt: -1 }).skip(skip).limit(limit).populate('student').populate('items.menuItem');
        const totalOrders = await Order.countDocuments();
        
        res.json({ page, limit, totalOrders, totalPages: Math.ceil(totalOrders / limit), orders });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.get('/:id', async (req, res) => {
    try {
        const order = await Order.findById(req.params.id).populate('student').populate('items.menuItem');
        if (!order) return res.status(404).json({ error: 'Order not found' });
        res.json(order);
    } catch (err) {
        res.status(400).json({ error: 'Invalid ID' });
    }
});

router.patch('/:id/status', async (req, res) => {
    try {
        const { status } = req.body;
        const allowedStatuses = ['PLACED', 'PREPARING', 'DELIVERED', 'CANCELLED'];
        if (!allowedStatuses.includes(status)) throw new Error("Invalid status");

        const order = await Order.findByIdAndUpdate(req.params.id, { status }, { new: true, runValidators: true }).populate('student').populate('items.menuItem');
        if (!order) return res.status(404).json({ error: 'Order not found' });
        res.json(order);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

router.delete('/:id', async (req, res) => {
    try {
        const order = await Order.findByIdAndDelete(req.params.id);
        if (!order) return res.status(404).json({ error: 'Order not found' });
        res.json({ message: "Order deleted successfully" });
    } catch (err) {
        res.status(400).json({ error: 'Invalid ID' });
    }
});

module.exports = router;