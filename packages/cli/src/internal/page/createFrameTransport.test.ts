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
    let uploadStarted: (() => void) | undefined;
    server.on(
      "request",
      (req: http.IncomingMessage, res: http.ServerResponse): void => {
        if ((req.url ?? "").startsWith("/__automovie/frame")) {
          transport.middleware(req, res, (): void => {
            res.statusCode = 404;
            res.end();
          });
          if (uploadStarted !== undefined) req.once("data", uploadStarted);
        } else {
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

      const late: string = transport.handle.url("frame-3");
      transport.handle.discard("frame-3");
      const cancelled: Response = await fetch(late, {
        method: "POST",
        body: payload,
      });
      assert.equal(transport.handle.take("frame-3"), undefined);
      assert.equal(cancelled.status, 404);

      const started: Promise<void> = new Promise<void>(
        (resolve: () => void): void => {
          uploadStarted = resolve;
        },
      );
      const request: http.ClientRequest = http.request(
        transport.handle.url("frame-4"),
        { method: "POST", headers: { "Content-Length": payload.length } },
      );
      const ended: Promise<number | undefined> = new Promise(
        (resolve, reject): void => {
          request.once("error", reject);
          request.once("response", (received: http.IncomingMessage): void => {
            received.resume();
            resolve(received.statusCode);
          });
        },
      );
      request.write(payload.subarray(0, 1));
      await started;
      transport.handle.discard("frame-4");
      request.end(payload.subarray(1));
      assert.equal(await ended, 404);
      assert.equal(transport.handle.take("frame-4"), undefined);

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
