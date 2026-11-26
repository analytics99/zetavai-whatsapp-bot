// Zetavai WhatsApp auto-reply (rule-based, no AI)
// Env vars needed: VERIFY_TOKEN, WHATSAPP_TOKEN, PHONE_NUMBER_ID

const GRAPH = "https://graph.facebook.com/v21.0";

// WhatsApp list row titles: max 24 characters.
const MENU = [
  { id: "website", title: "Website Development" },
  { id: "tools", title: "Digital Tools & Apps" },
  { id: "automation", title: "Automation & Chatbots" },
  { id: "branding", title: "Branding & Design" },
  { id: "team", title: "Talk to Our Team" },
];

const REPLIES = {
  website:
    "Great choice! 🚀 We build fast, modern websites, from simple business sites to full online stores.\n\nTell us a bit about your business and what you need, and our team will share ideas and a quote.",
  tools:
    "Awesome! 🛠️ We create custom digital tools and apps that fit how your business actually works: dashboards, booking systems, internal tools and more.\n\nTell us what you'd like to build or fix, and we'll take it from there.",
  automation:
    "Smart move! ⚙️ We set up automations and chatbots (like this one!) to save you time on replies, bookings, follow-ups and routine work.\n\nTell us which task you'd like to automate.",
  branding:
    "Love it! 🎨 We help with logos, brand identity and digital designs that make your business stand out online.\n\nShare a few details about your brand and we'll get back to you.",
  team:
    "Sure! 🙌 Please share your name and a short note on what you need. A member of the Zetavai team will reply to you shortly.",
};

async function send(payload) {
  const r = await fetch(`${GRAPH}/${process.env.PHONE_NUMBER_ID}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ messaging_product: "whatsapp", ...payload }),
  });
  if (!r.ok) console.error("Send failed:", r.status, await r.text());
}

const sendText = (to, body) => send({ to, type: "text", text: { body } });

const sendMenu = (to) =>
  send({
    to,
    type: "interactive",
    interactive: {
      type: "list",
      body: {
        text: "Hey! Welcome to Zetavai 👋\n\nWe build digital solutions, from custom tools to websites and everything in between.\n\nWhat would you like to explore today? Please select an option below.",
      },
      action: {
        button: "Our services",
        sections: [{ title: "Choose a service", rows: MENU }],
      },
    },
  });

module.exports = async (req, res) => {
  // Meta webhook verification
  if (req.method === "GET") {
    const { "hub.mode": mode, "hub.verify_token": token, "hub.challenge": challenge } = req.query;
    if (mode === "subscribe" && token === process.env.VERIFY_TOKEN) {
      return res.status(200).send(challenge);
    }
    return res.status(403).send("Forbidden");
  }

  // Incoming messages
  if (req.method === "POST") {
    try {
      const msg = req.body?.entry?.[0]?.changes?.[0]?.value?.messages?.[0];
      if (msg) {
        const to = msg.from;
        const picked = msg.interactive?.list_reply?.id;
        if (picked && REPLIES[picked]) {
          await sendText(to, REPLIES[picked]);
        } else {
          await sendMenu(to); // any other message -> show the menu
        }
      }
    } catch (e) {
      console.error(e);
    }
    return res.status(200).send("OK");
  }

  res.status(405).send("Method not allowed");
};
