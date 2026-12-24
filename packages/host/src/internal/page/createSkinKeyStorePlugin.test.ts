import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import * as fs from "node:fs";
import * as http from "node:http";
import type { AddressInfo } from "node:net";
import * as os from "node:os";
import * as path from "node:path";
import { gunzipSync } from "node:zlib";
import { describe, test } from "vitest";

import { createSkinKeyStorePlugin } from "./createSkinKeyStorePlugin";

describe("createSkinKeyStorePlugin", (): void => {
  /** Serve a store of a new production for the length of a run. */
  async function serve(
    limit: number,
    run: (
      ask: (method: string, address: string, body?: Buffer, headers?: http.OutgoingHttpHeaders) => Promise<[number, Buffer]>,
      restart: () => void,
    ) => Promise<void>,
  ): Promise<void> {
    const root: string = fs.mkdtempSync(path.join(os.tmpdir(), "automovie-skin-keys-"));
    let handler!: http.RequestListener;
    const server: http.Server = http.createServer((req, res): void => {
      // The page's server cuts the route off.
      req.url = req.url!.slice("/__automovie/skin-keys".length);
      handler(req, res);
    });
    await new Promise<void>((resolve): void => void server.listen(0, "127.0.0.1", resolve));
    const { port } = server.address() as AddressInfo;
    function restart(): void {
      const { configureServer } = createSkinKeyStorePlugin(root, port, limit) as unknown as {
        configureServer(host: object): void;
      };
      configureServer({ middlewares: { use: (_: string, fn: http.RequestListener): void => void (handler = fn) } });
    }
    restart();
    try {
      await run(
        (method, address, body, headers = {}) =>
          new Promise((resolve, reject): void => {
            http
              .request(
                {
                  host: "127.0.0.1", port, method, path: `/__automovie/skin-keys/${address}`,
                  headers: {
                    "sec-fetch-site": "same-origin",
                    origin: `http://127.0.0.1:${port}`,
                    "content-length": body?.length ?? 0,
                    ...headers,
                  },
                },
                (res): void => {
                  const parts: Buffer[] = [];
                  res.on("data", (part: Buffer): void => void parts.push(part));
                  res.on("end", (): void => resolve([res.statusCode!, Buffer.concat(parts)]));
                },
              )
              .on("error", reject)
              .end(body);
          }),
        restart,
      );
    } finally {
      await new Promise((resolve): void => void server.close(resolve));
      fs.rmSync(root, { recursive: true });
    }
  }

  const address = (digit: string): string => digit.repeat(64);

  test("gives an entry back to a later server", async (): Promise<void> => {
    await serve(1_000, async (ask, restart): Promise<void> => {
      const body: Buffer = Buffer.from([1, 2, 3]);
      assert.deepEqual(await ask("GET", address("a")), [204, Buffer.alloc(0)]);
      assert.equal((await ask("PUT", address("a"), body))[0], 204);
      restart();
      assert.deepEqual(await ask("GET", address("a")), [200, body]);
    });
  });

  test("compresses an entry on the disk and for a client that opens it", async (): Promise<void> => {
    await serve(1_000, async (ask): Promise<void> => {
      const body: Buffer = Buffer.alloc(5_000, 7);
      await ask("PUT", address("a"), body);
      const [status, packed] = await ask("GET", address("a"), undefined, { "accept-encoding": "br, gzip" });
      assert.equal(status, 200);
      assert.ok(packed.length < 100);
      assert.deepEqual(gunzipSync(packed), body);
      assert.deepEqual(await ask("GET", address("a")), [200, body]);
    });
  });

  test("drops the entries read longest ago past its limit", async (): Promise<void> => {
    await serve(1_000, async (ask): Promise<void> => {
      const pause = (): Promise<unknown> => new Promise((resolve): void => void setTimeout(resolve, 30));
      for (const digit of ["a", "b", "c"]) {
        await ask("PUT", address(digit), randomBytes(300));
        await pause();
      }
      assert.equal((await ask("GET", address("a")))[0], 200);
      await pause();
      await ask("PUT", address("d"), randomBytes(300));
      // The store trims after it has answered.
      for (let tries: number = 0; tries < 50 && (await ask("GET", address("c")))[0] !== 204; ++tries) await pause();
      const left: number[] = [];
      for (const digit of ["a", "b", "c", "d"]) left.push((await ask("GET", address(digit)))[0]);
      assert.deepEqual(left, [200, 204, 204, 200]);
    });
  });

  test("refuses another site, another address and an entry without a size", async (): Promise<void> => {
    await serve(1_000, async (ask): Promise<void> => {
      const body: Buffer = Buffer.from([1]);
      assert.equal((await ask("GET", address("a"), undefined, { "sec-fetch-site": "cross-site" }))[0], 403);
      assert.equal((await ask("GET", address("a"), undefined, { host: "example.com" }))[0], 403);
      assert.equal((await ask("PUT", address("a"), body, { origin: "http://example.com" }))[0], 403);
      assert.equal((await ask("GET", "../package.json"))[0], 403);
      assert.equal((await ask("DELETE", address("a")))[0], 405);
      assert.equal((await ask("PUT", address("a")))[0], 413);
      assert.equal((await ask("GET", address("a")))[0], 204);
    });
  });
});
