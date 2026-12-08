import assert from "node:assert/strict";
import * as http from "node:http";
import { describe, test } from "vitest";

import type { IFrameTransport } from "./IFrameTransport";
import { createFrameTransport } from "./createFrameTransport";

describe("createFrameTransport", (): void => {
  test("receives raw binary POST bodies by transfer id, returns them once and clears on close", async (): Promise<void> => {
    const server: http.Server = http.createServer();
    await new Promise<undefined>((resolve: (value: undefined) => void): void => {
      server.listen(0, "127.0.0.1", (): void => resolve(undefined));
    });
    const address = server.address();
    assert.ok(address !== null && typeof address === "object");
    const transport: IFrameTransport = createFrameTransport(address.port);
    server.on(
      "request",
      (req: http.IncomingMessage, res: http.ServerResponse): void => {
        if ((req.url ?? "").startsWith("/__automovie/frame"))
          transport.middleware(req, res, (): void => {
            res.statusCode = 404;
            res.end();
          });
        else {
          res.statusCode = 404;
          res.end();
        }
      },
    );
    try {
      const payload: Uint8Array<ArrayBuffer> = new Uint8Array([
        1, 2, 3, 255, 10, 20, 30, 128,
      ]);
      const response: Response = await fetch(transport.handle.url("frame-1"), {
        method: "POST",
        headers: { "Content-Type": "application/octet-stream" },
        body: payload,
      });
      assert.equal(response.status, 204);
      const received: Uint8Array | undefined = transport.handle.take("frame-1");
      assert.ok(received !== undefined);
      assert.deepEqual([...received], [...payload]);
      assert.equal(transport.handle.take("frame-1"), undefined);

      const second: Response = await fetch(transport.handle.url("frame-2"), {
        method: "POST",
        body: payload,
      });
      assert.equal(second.status, 204);
      transport.handle.discard("frame-2");
      assert.equal(transport.handle.take("frame-2"), undefined);

      const bad: Response = await fetch(
        `http://127.0.0.1:${address.port}/__automovie/frame`,
        { method: "POST", body: payload },
      );
      assert.equal(bad.status, 400);
    } finally {
      transport.clear();
      server.closeAllConnections();
      await new Promise<undefined>((resolve: (value: undefined) => void): void => {
        server.close((): void => resolve(undefined));
      });
    }
  });
});
