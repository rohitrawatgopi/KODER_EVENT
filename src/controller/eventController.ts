import { format } from "date-fns";
import type { Request, Response } from "express";
import Event from "../models/event.js";

const formatDate = (date: Date) => format(new Date(date), "dd-MMM-yyyy");

const generateEventStatus = (date: Date) => {
  const today = new Date();
  const eventDate = new Date(date);
  today.setHours(0, 0, 0, 0);
  eventDate.setHours(0, 0, 0, 0);

  if (eventDate > today) return "Upcoming";
  else if (eventDate.getTime() === today.getTime()) return "Ongoing";
  else return "Completed";
};

// Get all events
export const getAllEvents = async (req: Request, res: Response) => {
  try {
    const events = await Event.find();
    const formatted = events.map((e) => ({
      ...e.toObject(),
      formatted_date: formatDate(e.date),
      status: generateEventStatus(e.date),
      available_seats: e.capacity - e.booked_seats.length,
    }));
    res.json(formatted);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to fetch events" });
  }
};

// Get single event by ID
export const getEventById = async (req: Request, res: Response) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ error: "Event not found" });

    res.json({
      ...event.toObject(),
      formatted_date: formatDate(event.date),
      status: generateEventStatus(event.date),
      available_seats: event.capacity - event.booked_seats.length,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to fetch event" });
  }
};

// Create event
export const createEvent = async (req: Request, res: Response) => {
  try {
    const {
      title,
      description,
      date,
      time,
      location,
      capacity,
      category,
      price,
      image_url,
    } = req.body;

    const userId = (req.user as { userId: string }).userId;

    const newEvent = await Event.create({
      title,
      description,
      date,
      time,
      location,
      capacity,
      category,
      price: price || 0,
      image_url: image_url || "",
      booked_seats: [],
      created_by: userId,
    });

    res.status(201).json({
      message: "Event created successfully",
      event: {
        ...newEvent.toObject(),
        formatted_date: formatDate(newEvent.date),
        status: generateEventStatus(newEvent.date),
        available_seats: newEvent.capacity - newEvent.booked_seats.length,
      },
    });
  } catch (error) {
    console.error("Create event error:", error);
    res.status(500).json({ error: "Failed to create event" });
  }
};

// Update event
export const updateEvent = async (req: Request, res: Response) => {
  try {
    const {
      title,
      description,
      date,
      time,
      location,
      capacity,
      category,
      price,
      image_url,
    } = req.body;

    const updated = await Event.findByIdAndUpdate(
      req.params.id,
      {
        title,
        description,
        date,
        time,
        location,
        capacity,
        category,
        price,
        image_url,
      },
      { new: true }
    );

    if (!updated) return res.status(404).json({ error: "Event not found" });

    res.json({
      message: "Event updated",
      event: {
        ...updated.toObject(),
        formatted_date: formatDate(updated.date),
        status: generateEventStatus(updated.date),
        available_seats: updated.capacity - updated.booked_seats.length,
      },
    });
  } catch (error) {
    console.error("Update event error:", error);
    res.status(500).json({ error: "Failed to update event" });
  }
};

// Delete event
export const deleteEvent = async (req: Request, res: Response) => {
  try {
    const deleted = await Event.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: "Event not found" });

    res.json({ message: "Event deleted successfully" });
  } catch (error) {
    console.error("Delete event error:", error);
    res.status(500).json({ error: "Failed to delete event" });
  }
};

// Search events by title or category
export const searchEvents = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    console.log("search COntroller");

    const query = req.params.search || "";
    console.log("dsfdsfsd");
    console.log(query);

    const events = await Event.find({
      $or: [
        { title: { $regex: query, $options: "i" } },
        { category: { $regex: query, $options: "i" } },
      ],
    }).sort({ date: -1 });

    const formattedEvents = events.map((event) => ({
      ...event.toObject(),
      formatted_date: formatDate(event.date),
      status: generateEventStatus(event.date),
      available_seats: event.capacity - (event.booked_seats?.length || 0),
    }));

    res.json({ events: formattedEvents });
  } catch (error) {
    console.error("Search events error:", error);
    res.status(500).json({ error: "Failed to search events" });
  }
};
