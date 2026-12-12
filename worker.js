export default {
    async fetch(request, env) {
        const url = new URL(request.url);

        try {
            if (url.pathname === "/api/visit" &&
                request.method === "POST") {

                const { visitorId } = await request.json();

                if (typeof visitorId !== "string" ||
                    !/^[a-f0-9-]{36}$/i.test(visitorId)) {
                    return Response.json(
                        { error: "Invalid visitor ID" },
                        { status: 400 }
                    );
                }

                await env.DB.batch([
                    env.DB.prepare(
                        "INSERT OR IGNORE INTO visitors (id) VALUES (?)"
                    ).bind(visitorId),

                    env.DB.prepare(
                        "UPDATE visitor_count SET total = total + changes() WHERE id = 1"
                    )
                ]);

                const result = await env.DB.prepare(
                    "SELECT total FROM visitor_count WHERE id = 1"
                ).first();

                return Response.json(
                    { total: result?.total ?? 0 },
                    { headers: { "Cache-Control": "no-store" } }
                );
            }

            if (url.pathname === "/api/visitors") {
                const result = await env.DB.prepare(
                    "SELECT total FROM visitor_count WHERE id = 1"
                ).first();

                return Response.json(
                    { total: result?.total ?? 0 },
                    { headers: { "Cache-Control": "no-store" } }
                );
            }

            return env.ASSETS.fetch(request);

        } catch (error) {
            console.error(error);

            return Response.json(
                { error: "Server error" },
                { status: 500 }
            );
        }
    }
};
