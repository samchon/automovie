import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import * as fs from "node:fs";
import * as http from "node:http";
import * as net from "node:net";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "vitest";

import { createAssetPlugin } from "./createAssetPlugin";

/** The port that the page server states, which the test server does not listen on. */
const PORT: number = 4173;

interface IRecord {
  path: string;
  digest: string;
}

interface IReply {
  status: number;
  bytes: Buffer;
  headers: http.IncomingHttpHeaders;
}

interface IRequest {
  method?: string;
  site?: string;
}

/** What a plugin takes of the page server. */
interface IPageServer {
  middlewares: { use: (route: string, handler: http.RequestListener) => void };
  ssrLoadModule: () => Promise<Record<string, unknown>>;
}

function digestOf(bytes: Buffer): string {
  return `sha256:${createHash("sha256").update(bytes).digest("hex")}`;
}

/** A file that opens with a signature and goes on with every kind of byte. */
function file(signature: string): Buffer {
  return Buffer.concat([Buffer.from(signature, "latin1"), Buffer.of(0, 10, 13, 128, 255, 0)]);
}

const PNG: string = "\x89PNG\r\n\x1a\n";

/** Mount the route over a project whose record module exports what `load` gives. */
async function withRoute(
  load: () => unknown,
  run: (
    root: string,
    get: (query: Record<string, string> | URLSearchParams, request?: IRequest) => Promise<IReply>,
  ) => Promise<void>,
): Promise<void> {
  const base: string = fs.mkdtempSync(path.join(os.tmpdir(), "automovie-asset-"));
  const root: string = path.join(base, "film");
  fs.mkdirSync(path.join(root, "src"), { recursive: true });
  fs.writeFileSync(path.join(root, "package.json"), "{}");
  // The page server runs this module. Here `load` stands for its exports.
  fs.writeFileSync(path.join(root, "src", "assets.ts"), "export const assets = [];\n");
  const server: http.Server = http.createServer();
  const configure = createAssetPlugin(root, PORT).configureServer as unknown as (server: IPageServer) => void;
  configure({
    middlewares: {
      use: (route, handler): void => {
        assert.equal(route, "/__automovie/asset");
        server.on("request", handler);
      },
    },
    ssrLoadModule: async () => ({ assets: load() }),
  });
  try {
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const { port } = server.address() as net.AddressInfo;
    await run(root, (query, { method = "GET", site = "same-origin" } = {}) =>
      new Promise<IReply>((resolve, reject) => {
        http.request({
          host: "127.0.0.1", port, method, path: `/?${new URLSearchParams(query)}`,
          headers: { host: `127.0.0.1:${PORT}`, "sec-fetch-site": site },
        }, (response) => {
          const chunks: Buffer[] = [];
          response.on("data", (chunk: Buffer) => chunks.push(chunk));
          response.on("error", reject);
          response.on("end", () => resolve({
            status: response.statusCode!, bytes: Buffer.concat(chunks), headers: response.headers,
          }));
        }).on("error", reject).end();
      }));
  } finally {
    server.closeAllConnections();
    await new Promise<void>((resolve) => server.close(() => resolve()));
    fs.rmSync(base, { recursive: true });
  }
}

function assertRefused({ status, bytes }: IReply, expected: number, label: string): void {
  assert.deepEqual([status, bytes.length], [expected, 0], label);
}

describe("createAssetPlugin", (): void => {
  test("gives recorded fonts and images whole, and no file of another format", async (): Promise<void> => {
    const given: readonly Buffer[] = [
      "\0\x01\0\0", "true", "ttcf", PNG, "\xff\xd8\xff", "RIFF\x10\0\0\0WEBP", "#?RADIANCE\n", "#?RGBE\n",
    ].map(file);
    const others: readonly Buffer[] = [
      ...["P6\n1 1\n255\n", "GIF89a", "RIFF\x10\0\0\0WAVE", "<svg>", "\x89PNG\n"].map(file), Buffer.alloc(0),
    ];
    const files: readonly Buffer[] = [...given, ...others];
    const records: IRecord[] = files.map((bytes, at) => ({ path: `src/a & b ${at}`, digest: digestOf(bytes) }));
    await withRoute(() => records, async (root, get): Promise<void> => {
      for (const [at, bytes] of files.entries()) {
        const { path: asset, digest } = records[at]!;
        fs.writeFileSync(path.join(root, asset), bytes);
        const reply: IReply = await get({ asset, digest });
        if (at >= given.length) {
          assertRefused(reply, 403, asset);
          continue;
        }
        assert.deepEqual([reply.status, reply.bytes], [200, bytes], asset);
        assert.deepEqual(
          ["content-type", "x-content-type-options", "cache-control"].map((name) => reply.headers[name]),
          ["application/octet-stream", "nosniff", "no-store"],
        );
      }
    });
  });

  test("refuses a path and digest that no record joins before it looks for the file", async (): Promise<void> => {
    const bytes: Buffer = file(PNG);
    const digest: string = digestOf(bytes);
    const other: string = digestOf(file("true"));
    const records: IRecord[] = [
      { path: "src/here.png", digest: other },
      { path: "src/here.png", digest },
      { path: "src/absent.png", digest },
      { path: "src/other.ttf", digest: other },
    ];
    await withRoute(() => records, async (root, get): Promise<void> => {
      for (const name of ["here.png", "unrecorded.png"]) fs.writeFileSync(path.join(root, "src", name), bytes);
      assert.equal((await get({ asset: "src/here.png", digest })).status, 200, "the last record of a path counts");
      assertRefused(await get({ asset: "src/absent.png", digest }), 404, "a recorded file is looked for");
      // An absent file would give 404 if one of these reached the disk.
      for (const [label, query] of [
        ["a file without a record", { asset: "src/unrecorded.png", digest }],
        ["an absent file without a record", { asset: "src/nowhere.png", digest }],
        ["the digest of an earlier record", { asset: "src/here.png", digest: other }],
        ["the digest of another file", { asset: "src/absent.png", digest: other }],
        ["a digest in capitals", { asset: "src/absent.png", digest: digest.toUpperCase() }],
        ["no digest", { asset: "src/absent.png" }],
        ["no file", { digest }],
      ] as const)
        assertRefused(await get({ ...query }), 403, label);
      for (const [name, value] of [["digest", digest], ["asset", "src/absent.png"]] as const) {
        const query: URLSearchParams = new URLSearchParams({ asset: "src/absent.png", digest });
        query.append(name, value);
        assertRefused(await get(query), 403, `a second ${name}`);
      }
    });
  });

  test("answers a changed file without its bytes or digest until the recorded bytes are back", async (): Promise<void> => {
    const bytes: Buffer = file(PNG);
    const changed: Buffer = Buffer.concat([bytes, Buffer.of(1)]);
    const query = { asset: "src/a.png", digest: digestOf(bytes) };
    await withRoute(() => [{ path: query.asset, digest: query.digest }], async (root, get): Promise<void> => {
      const target: string = path.join(root, query.asset);
      fs.writeFileSync(target, bytes);
      assert.equal((await get(query)).status, 200);
      fs.writeFileSync(target, changed);
      const reply: IReply = await get(query);
      assertRefused(reply, 409, "changed bytes");
      assert.ok(!JSON.stringify(reply.headers).includes(digestOf(changed).slice("sha256:".length)));
      assertRefused(await get({ ...query, digest: digestOf(changed) }), 403, "the digest of the changed bytes");
      fs.writeFileSync(target, bytes);
      assert.deepEqual((await get(query)).bytes, bytes);
    });
  });

  test("no record opens a hidden, reserved, installed, outside or linked file, or one for another origin", async (): Promise<void> => {
    const bytes: Buffer = file(PNG);
    const digest: string = digestOf(bytes);
    const closed: readonly string[] = [
      "../outside/a.png", "src/../src/a.png", "src/.hidden.png", ".git/a.png", "node_modules/pack/a.png", "link/a.png", "src",
    ];
    const records: IRecord[] = [...closed, "src/a.png"].map((asset) => ({ path: asset, digest }));
    await withRoute(() => records, async (root, get): Promise<void> => {
      const outside: string = path.join(root, "..", "outside");
      for (const folder of [outside, path.join(root, ".git"), path.join(root, "node_modules", "pack")])
        fs.mkdirSync(folder, { recursive: true });
      fs.symlinkSync(outside, path.join(root, "link"), "junction");
      for (const { path: asset } of records)
        if (asset.endsWith(".png")) fs.writeFileSync(path.join(root, asset), bytes);
      for (const asset of closed) assertRefused(await get({ asset, digest }), 403, asset);
      assertRefused(await get({ asset: "src/a.png", digest }, { site: "cross-site" }), 403, "another origin");
      assertRefused(await get({ asset: "src/a.png", digest }, { method: "POST" }), 403, "another method");
      assert.equal((await get({ asset: "src/a.png", digest })).status, 200);
    });
  });

  test("records that cannot be read refuse the file as a fault of the server", async (): Promise<void> => {
    const bytes: Buffer = file(PNG);
    for (const load of [
      (): unknown => ({ "src/a.png": digestOf(bytes) }),
      (): unknown => { throw new Error("The record module does not run."); },
    ])
      await withRoute(load, async (root, get): Promise<void> => {
        fs.writeFileSync(path.join(root, "src", "a.png"), bytes);
        assertRefused(await get({ asset: "src/a.png", digest: digestOf(bytes) }), 500, "unread records");
      });
  });
});
