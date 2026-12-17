import assert from "node:assert/strict";
import * as http from "node:http";
import type { AddressInfo } from "node:net";
import { describe, test } from "vitest";

import type { IFrameBufferSlot } from "./IFrameBufferSlot";
import { createFrameBufferSlot } from "./createFrameBufferSlot";
import type { IFrameTransport } from "./IFrameTransport";
import { createFrameTransport } from "./createFrameTransport";

describe("createFrameTransport", (): void => {
  test("receives raw binary POST bodies by transfer id, returns them once and clears on close", async (): Promise<void> => {
    const server: http.Server = http.createServer();
    await new Promise<undefined>((resolve: (value: undefined) => void): void => {
      server.listen(0, "127.0.0.1", (): void => resolve(undefined));
    });
    const address: AddressInfo | string | null = server.address();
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
      const response: Response = await fetch(
        transport.handle.url("frame-1", payload.length),
        {
          method: "POST",
          headers: { "Content-Type": "application/octet-stream" },
          body: payload,
        },
      );
      assert.equal(response.status, 204);
      const received: Uint8Array | undefined = transport.handle.take("frame-1");
      assert.ok(received !== undefined);
      assert.deepEqual([...received], [...payload]);
      assert.equal(transport.handle.take("frame-1"), undefined);

      const second: Response = await fetch(
        transport.handle.url("frame-2", payload.length),
        { method: "POST", body: new Uint8Array(payload.length).fill(78) },
      );
      assert.equal(second.status, 204);
      transport.handle.discard("frame-2");
      assert.deepEqual([...received], [...payload]);
      assert.equal(transport.handle.take("frame-2"), undefined);

      const late: string = transport.handle.url("frame-3", payload.length);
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
        transport.handle.url("frame-4", payload.length),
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

      const wrongLength: Response = await fetch(
        transport.handle.url("wrong-length", payload.length),
        { method: "POST", body: payload.subarray(1) },
      );
      assert.equal(wrongLength.status, 400);
      assert.equal(transport.handle.take("wrong-length"), undefined);

      function chunked(
        id: string,
        chunks: readonly Uint8Array[],
      ): Promise<number | undefined> {
        return new Promise((resolve, reject): void => {
          const upload: http.ClientRequest = http.request(
            transport.handle.url(id, payload.length),
            { method: "POST", headers: { "Transfer-Encoding": "chunked" } },
            (reply: http.IncomingMessage): void => {
              reply.resume();
              resolve(reply.statusCode);
            },
          );
          upload.once("error", reject);
          for (const chunk of chunks) upload.write(chunk);
          upload.end();
        });
      }
      assert.equal(await chunked("chunked-short", [payload.subarray(1)]), 400);
      assert.equal(transport.handle.take("chunked-short"), undefined);
      assert.equal(await chunked("chunked-long", [payload, payload]), 400);
      assert.equal(transport.handle.take("chunked-long"), undefined);
      assert.equal(
        await chunked("chunked-exact", [payload.subarray(0, 1), payload.subarray(1)]),
        204,
      );
      assert.deepEqual([...transport.handle.take("chunked-exact")!], [...payload]);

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

test("only completed private rasters return to a single reusable slot", async (): Promise<void> => {
  const server: http.Server = http.createServer();
  await new Promise<undefined>((resolve: (value: undefined) => void): void => {
    server.listen(0, "127.0.0.1", (): void => resolve(undefined));
  });
  const address: AddressInfo | string | null = server.address();
  assert.ok(address !== null && typeof address === "object");
  const slot: IFrameBufferSlot = createFrameBufferSlot();
  const transport: IFrameTransport = createFrameTransport(address.port, slot);
  server.on("request", (request: http.IncomingMessage, response: http.ServerResponse): void => {
    transport.middleware(request, response, (): void => { assert.fail("Expected POST"); });
  });
  async function upload(id: number): Promise<Uint8Array> {
    const data: Uint8Array<ArrayBuffer> = new Uint8Array(32768).fill(id);
    const response: Response = await fetch(transport.handle.url(String(id), data.length), {
      method: "POST", body: data,
    });
    assert.equal(response.status, 204);
    const received: Uint8Array | undefined = transport.handle.take(String(id));
    assert.ok(received !== undefined);
    assert.ok(received.every((value: number): boolean => value === id));
    return new Uint8Array(received.buffer, received.byteOffset, received.length);
  }
  try {
    const [first, second]: [Uint8Array, Uint8Array] = await Promise.all([upload(1), upload(2)]);
    assert.notEqual(first.buffer, second.buffer);
    slot.release(first.subarray(1));
    slot.release(new Uint8Array(first.length));
    const third: Uint8Array = await upload(3);
    assert.notEqual(third.buffer, first.buffer);
    assert.ok(first.every((value: number): boolean => value === 1));
    slot.release(first);
    slot.release(second);
    const fourth: Uint8Array = await upload(4);
    assert.equal(fourth.buffer, first.buffer);
    const fifth: Uint8Array = await upload(5);
    assert.notEqual(fifth.buffer, second.buffer);
    assert.ok(third.every((value: number): boolean => value === 3));
    slot.release(fifth);
    transport.clear();
    slot.release(fourth);
    const restart: Uint8Array = await upload(6);
    assert.notEqual(restart.buffer, fifth.buffer);
    assert.notEqual(restart.buffer, fourth.buffer);
  } finally {
    transport.clear();
    server.closeAllConnections();
    await new Promise<undefined>((resolve: (value: undefined) => void): void => {
      server.close((): void => resolve(undefined));
    });
  }
});
