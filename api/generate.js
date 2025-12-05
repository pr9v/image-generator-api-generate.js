export default async function handler(req, res) {
  // allow GET or POST (Google Sites uses GET-like query)
  const prompt = req.query.prompt || (req.method === "POST" && req.body && req.body.prompt);
  if (!prompt) return res.status(400).json({ error: "Prompt required" });

  try {
    // upstream API (your given api)
    const upstream = `http://64.227.155.90:5000/api/generate?prompt=${encodeURIComponent(prompt)}`;

    const upstreamResp = await fetch(upstream);

    // if upstream returns JSON (like { "image": "https://..." })
    const contentType = upstreamResp.headers.get("content-type") || "";

    if (contentType.includes("application/json")) {
      const data = await upstreamResp.json();
      // forward JSON response as-is
      res.setHeader("Content-Type", "application/json");
      return res.status(200).json(data);
    }

    // else assume it's binary image data (png/jpg/etc). Stream it back.
    const buffer = Buffer.from(await upstreamResp.arrayBuffer());
    // set same content-type so browsers understand
    res.setHeader("Content-Type", contentType || "image/png");
    res.setHeader("Cache-Control", "public, max-age=0, must-revalidate");
    return res.status(200).send(buffer);

  } catch (err) {
    console.error("Upstream error:", err);
    return res.status(500).json({ error: "Failed to contact upstream image API" });
  }
}
