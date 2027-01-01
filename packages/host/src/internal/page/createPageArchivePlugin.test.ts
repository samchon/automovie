import { AutoMovieCompiler, type IAutoMovieCompilerJobRequest } from "@automovie/compiler";
import assert from "node:assert/strict";
import childProcess from "node:child_process";
import { createHash, Hash } from "node:crypto";
import fsDefault, * as fs from "node:fs";
import fsPromises from "node:fs/promises";
import { syncBuiltinESMExports } from "node:module";
import * as net from "node:net";
import * as http from "node:http";
import * as os from "node:os";
import * as path from "node:path";
import { afterEach, describe, test, vi } from "vitest";

import { readProductionLayout } from "../production/layout/readProductionLayout";
import type { IStandInChild } from "../test/process/IStandInChild";
import { createStandInChild } from "../test/process/createStandInChild";
import { createSkinArchiveFixture } from "../test/skin/createSkinArchiveFixture";
import type { IBundleStore } from "./IBundleStore";
import type { IPageArchiveOutcome } from "./IPageArchiveOutcome";
import type { IPageArchivePluginOptions } from "./IPageArchivePluginOptions";
import type { IPageArchiveProgram } from "./IPageArchiveProgram";
import type { IPageArchiveRequest } from "./IPageArchiveRequest";
import { createBundleStore } from "./createBundleStore";
import { createPageArchivePlugin } from "./createPageArchivePlugin";
import { PAGE_ARCHIVE_BYTES } from "./PAGE_ARCHIVE_BYTES";
import { PAGE_ARCHIVE_REPORT } from "./PAGE_ARCHIVE_REPORT";
import { readPageArchiveProgram } from "./readPageArchiveProgram";
import { resolvePageArchive } from "./resolvePageArchive";
import { createPageArchiveMemory } from "./createPageArchiveMemory";

describe("createPageArchivePlugin", () => {
  const SDK = "fixture-sdk";
  const HASH: string = "a".repeat(64);
  const IDENTITY: string = `sha256:${HASH}`;
  const ARCHIVE: Buffer = createSkinArchiveFixture(IDENTITY);
  const PATH: string = `/__automovie/archive/skin/${HASH}`;
  const PREPARE: string = "/__automovie/archive/skin/prepare";

  interface IReply {
    status: number;
    headers: http.IncomingHttpHeaders;
    body: Buffer;
  }

  interface IRequestOptions {
    headers?: Record<string, string>;
    body?: Buffer | string;
    /** Override the declared length; null streams the body chunked. */
    contentLength?: number | null;
  }

  interface IServer {
    port: number;
    root: string;
    request(
      method: string,
      target: string,
      options?: IRequestOptions,
    ): Promise<IReply>;
    stop(): Promise<void>;
    close(): Promise<void>;
  }

  /**
   * Mount the plugin on a real loopback server behind a faithful subset of
   * connect's routing: the first prefix matching at a `/` or `.` boundary
   * takes the request, with the prefix stripped from its URL.
   */
  async function startServer(
    root: string,
    options?: IPageArchivePluginOptions,
    onResponse?: (response: http.ServerResponse) => void,
  ): Promise<IServer> {
    const routes: {
      prefix: string;
      handle: (req: http.IncomingMessage, res: http.ServerResponse) => void;
    }[] = [];
    const server: http.Server = http.createServer(
      (req: http.IncomingMessage, res: http.ServerResponse): void => {
        const url: string = req.url ?? "/";
        const route = routes.find(({ prefix }): boolean => {
          if (!url.toLowerCase().startsWith(prefix.toLowerCase())) return false;
          if (url.length === prefix.length) return true;
          const terminator: string = url[prefix.length]!;
          return terminator === "/" || terminator === "." || terminator === "?";
        });
        if (route === undefined) {
          res.statusCode = 404;
          res.end();
          return;
        }
        req.url = url.slice(route.prefix.length) || "/";
        onResponse?.(res);
        route.handle(req, res);
      },
    );
    await new Promise<void>((resolve: () => void): void => {
      server.listen(0, "127.0.0.1", resolve);
    });
    const port: number = (server.address() as net.AddressInfo).port;
    // The host header must name the server's port, so the plugin is built
    // once it is known; the dispatcher reads the routes live.
    const plugin = createPageArchivePlugin(root, port, { sdkIdentity: async () => SDK, ...options });
    plugin.configureServer({
      middlewares: {
        use: (
          route: string,
          handle: (req: http.IncomingMessage, res: http.ServerResponse) => void,
        ): void => {
          routes.push({ prefix: route, handle });
        },
      },
    });
    async function request(
      method: string,
      target: string,
      options?: IRequestOptions,
    ): Promise<IReply> {
      const headers: Record<string, string> = {
        host: `127.0.0.1:${port}`,
        "sec-fetch-site": "same-origin",
        connection: "close",
        ...options?.headers,
      };
      const body: Buffer | undefined =
        options?.body === undefined
          ? undefined
          : Buffer.isBuffer(options.body)
            ? options.body
            : Buffer.from(options.body);
      return await new Promise<IReply>(
        (resolve: (reply: IReply) => void, reject: (error: unknown) => void): void => {
          const req: http.ClientRequest = http.request(
            {
              host: "127.0.0.1",
              port,
              method,
              path: target,
              headers: {
                ...headers,
                ...(options?.contentLength === null
                  ? {}
                  : {
                      "content-length":
                        options?.contentLength ?? (body?.byteLength ?? 0),
                    }),
              },
            },
            (res: http.IncomingMessage): void => {
              const chunks: Buffer[] = [];
              res.on("data", (chunk: Buffer): void => {
                chunks.push(chunk);
              });
              res.on("end", (): void => {
                resolve({
                  status: res.statusCode!,
                  headers: res.headers,
                  body: Buffer.concat(chunks),
                });
              });
            },
          );
          req.on("error", reject);
          if (body !== undefined) req.write(body);
          req.end();
        },
      );
    }
    return {
      port,
      root,
      request,
      stop: plugin.close,
      close: async (): Promise<void> => {
        try {
          await plugin.close();
        } finally {
          await new Promise<void>((resolve) => { server.close(() => resolve()); });
        }
      },
    };
  }

  /** A request negotiates progress records after joining its preparation. */
  function observeQueue(queue: ReturnType<typeof barrier>[]) {
    let index = 0;
    return (response: http.ServerResponse): void => {
      const arrived = queue[index++]!;
      const headers = response.req.headers;
      const accept = headers.accept;
      Object.defineProperty(headers, "accept", {
        configurable: true,
        get() {
          arrived.resolve();
          return accept;
        },
      });
    };
  }

  function barrier(): { promise: Promise<void>; resolve: () => void } {
    let release!: () => void;
    const promise = new Promise<void>((resolve) => { release = resolve; });
    return { promise, resolve: release };
  }

  /** The write headers a same-origin page sends. */
  function writeHeaders(port: number): Record<string, string> {
    return { origin: `http://127.0.0.1:${port}` };
  }

  function withRoot(run: (root: string) => Promise<void>): Promise<void> {
    const root: string = fs.mkdtempSync(
      path.join(os.tmpdir(), "automovie-skin-cache-"),
    );
    return run(root).finally(() =>
      fs.rmSync(root, { recursive: true, force: true }),
    );
  }

  test("the SDK route refuses specimen entries and inputs without an identity, and stores nothing of a failed child", async (): Promise<void> => {
    await withRoot(async (root: string): Promise<void> => {
      let runs: number = 0;
      const server: IServer = await startServer(root, {
        onPrepare: (): void => { ++runs; },
      });
      try {
        const target: string = "/__automovie/archive/skin/resolved";
        const headers = writeHeaders(server.port);
        const body: string = JSON.stringify({
          preparation: { identity: IDENTITY, parameters: {}, skeleton: {}, construction: {} },
        });
        assert.equal((await server.request("POST", target, { body })).status, 403);
        assert.equal((await server.request("POST", target, {
          headers, body: prepareBody({}),
        })).status, 400);
        for (const partial of [
          { preparation: { identity: "one" } },
          { preparation: { identity: IDENTITY }, entry: "src/prepare.ts" },
        ])
          assert.equal((await server.request("POST", target, {
            headers, body: JSON.stringify(partial),
          })).status, 400);
        // The production of this test has no program that bundles the child.
        const failed: IReply = await server.request("POST", target, { headers, body });
        assert.equal(failed.status, 500);
        const [error] = JSON.parse(failed.body.toString());
        assert.equal(error.kind, "run");
        assert.match(error.reason, /^build: /u);
        // Any producer has the route, and only its name is judged before the child starts.
        const other: IReply = await server.request("POST", "/__automovie/archive/cloth-bake/resolved", { headers, body });
        assert.equal(other.status, 500);
        assert.match(JSON.parse(other.body.toString())[0].reason, /^build: /u);
        assert.equal((await server.request("POST", "/__automovie/archive/Cloth/resolved", { headers, body })).status, 403);
        assert.equal(runs, 0);
        assert.equal(fs.existsSync(storeFile(root)), false);
        await server.stop();
        assert.equal((await server.request("POST", target, { headers, body })).status, 503);
      } finally {
        await server.close();
      }
    });
  });

  test("trims the store after a preparation and keeps what this server uses", async (): Promise<void> => {
    await withRoot(async (root: string): Promise<void> => {
      fs.mkdirSync(path.join(root, "src"));
      fs.writeFileSync(path.join(root, "src", "prepare.ts"), "export {};\n");
      fs.writeFileSync(
        path.join(root, "package.json"),
        JSON.stringify({ automovie: { archives: { maximumBytes: 1 } } }),
      );
      const former: string = path.join(path.dirname(storeFile(root)), "e".repeat(64));
      fs.mkdirSync(path.dirname(former), { recursive: true });
      fs.writeFileSync(former, ARCHIVE);
      const resume = barrier();
      const open = fsPromises.open;
      vi.spyOn(fsPromises, "open").mockImplementation(async (...args) => {
        if (args[0] === former) await resume.promise;
        return open(...args);
      });
      syncBuiltinESMExports();
      const server: IServer = await startServer(root, {
        prepare: async (request: IPageArchiveRequest) => {
          fs.writeFileSync(request.output, ARCHIVE);
          return { success: true as const, identity: IDENTITY, bytes: ARCHIVE.byteLength };
        },
      });
      try {
        const reply: IReply = await server.request("POST", PREPARE, {
          headers: writeHeaders(server.port),
          body: prepareBody({}),
        });
        assert.equal(reply.status, 200, reply.body.toString("utf8"));
        // Hold the trim at its header read until shutdown has started.
        const touches = vi.spyOn(fsPromises, "utimes");
        syncBuiltinESMExports();
        const current = storeFile(root);
        const releases = (): number => touches.mock.calls.filter(([file]) => file === current).length;
        const closing = server.stop();
        await new Promise<void>((resolve) => setImmediate(resolve));
        assert.equal(releases(), 0);
        resume.resolve();
        await closing;
        assert.equal(releases(), 1);
        assert.equal(fs.existsSync(former), false);
        assert.deepEqual(fs.readFileSync(current), ARCHIVE);
        assert.deepEqual(
          fs.readdirSync(path.join(root, ".cache", "automovie", "archive-use")),
          [],
        );
      } finally {
        resume.resolve();
        await server.stop().finally(() => server.close());
      }
    });
  });

  /**
   * Give a folder an esbuild that puts the entry and the modules beside it that
   * it names one after another, tells them, and refuses what the real one
   * refuses of an entry. Bundling itself is esbuild's own work.
   *
   * @returns How many builds it ran.
   */
  function linkEsbuild(folder: string): () => number {
    const linked: string = path.join(folder, "node_modules", "esbuild");
    const count: string = path.join(folder, "esbuild-count.txt");
    fs.mkdirSync(linked, { recursive: true });
    fs.writeFileSync(path.join(folder, "package.json"), JSON.stringify({ name: "linked", private: true }));
    fs.writeFileSync(count, "");
    fs.writeFileSync(path.join(linked, "package.json"), JSON.stringify({ name: "esbuild", main: "index.js" }));
    fs.writeFileSync(
      path.join(linked, "index.js"),
      [
        'const fs = require("node:fs");',
        'const path = require("node:path");',
        "exports.build = async (options) => {",
        `  fs.appendFileSync(${JSON.stringify(count)}, ".");`,
        '  const entry = JSON.parse(/from ("[^"]+")/.exec(options.stdin.contents)[1]);',
        "  const file = [entry, `${entry}.ts`, `${entry}.js`].find((one) => fs.existsSync(one));",
        "  if (file === undefined) throw new Error(`Could not resolve \"${entry}\"`);",
        '  const text = fs.readFileSync(file, "utf8");',
        '  if (!text.includes("prepareArchive"))',
        "    throw new Error(`No matching export in \"${file}\" for import \"prepareArchive\"`);",
        "  const parts = Array.from(text.matchAll(/from \"\\.\\/(\\w+)\"/g), ([, name]) =>",
        "    path.join(path.dirname(file), `${name}.ts`)).filter((part) => fs.existsSync(part));",
        "  const inputs = Object.fromEntries([file, ...parts].map((one) => [one, {}]));",
        "  for (const plugin of options.plugins)",
        "    plugin.setup({ initialOptions: options, onEnd: (end) => end({ errors: [], metafile: { inputs } }) });",
        '  return { outputFiles: [{ text: Object.keys(inputs).map((one) => fs.readFileSync(one, "utf8")).join("") }] };',
        "};",
      ].join("\n"),
    );
    return (): number => fs.statSync(count).size;
  }

  function digestSpec(spec: unknown): string {
    return `sha256:${createHash("sha256").update(JSON.stringify(spec ?? null)).digest("hex")}`;
  }

  /**
   * Play every child that prepares: it writes the archive of its input and
   * reports it. No process starts.
   *
   * @param kept The bytes of stage results that each child says it kept.
   * @returns The script that each child was started with.
   */
  function playChildren(
    kept?: () => number,
    archiveOf: (identity: string) => Buffer = createSkinArchiveFixture,
    account?: (
      limits: IAutoMovieCompilerJobRequest.ILimits,
      mode: "observe" | "bounded",
      finish: (usage?: IAutoMovieCompilerJobRequest.IUsage) => void,
    ) => void,
  ): string[] {
    const scripts: string[] = [];
    vi.spyOn(childProcess, "spawn").mockImplementation(((
      _program: string,
      args: readonly string[],
      { stdio }: { readonly stdio: readonly string[] },
    ): IStandInChild => {
      scripts.push(fs.readFileSync(args.at(-1)!, "utf8"));
      const child: IStandInChild = createStandInChild(stdio);
      child.stdin!.on("finish", (): void => {
        const { spec, output, limits, mode } = JSON.parse(Buffer.concat(child.input).toString()) as {
          spec: { preparation?: { identity: string } };
          output: string;
          limits: IAutoMovieCompilerJobRequest.ILimits;
          mode: "observe" | "bounded";
        };
        const identity: string = spec.preparation?.identity ?? digestSpec(spec);
        const archive: Buffer = archiveOf(identity);
        function finish(usage?: IAutoMovieCompilerJobRequest.IUsage): void {
          fs.writeFileSync(output, archive);
          const report = { identity, bytes: archive.byteLength, kept: kept?.(), usage };
          child.stdout!.write(`${PAGE_ARCHIVE_REPORT} ${JSON.stringify(report)}\n`);
          child.exit(0);
        }
        if (account) account(limits, mode, finish);
        else finish();
      });
      return child;
    }) as never);
    syncBuiltinESMExports();
    return scripts;
  }

  afterEach((): void => {
    vi.restoreAllMocks();
    syncBuiltinESMExports();
  });

  function storeFile(root: string, hash: string = HASH): string {
    return resolvePageArchive(archiveStore(root), "skin", hash, SDK).file;
  }

  function archiveStore(root: string): string {
    return readProductionLayout(root).cache("archive");
  }

  function writeStoreFile(
    root: string,
    bytes: Uint8Array,
    hash: string = HASH,
  ): void {
    fs.mkdirSync(path.dirname(storeFile(root, hash)), { recursive: true });
    fs.writeFileSync(storeFile(root, hash), bytes);
  }

  function prepareBody(fields: Record<string, unknown>): string {
    return JSON.stringify({
      identity: IDENTITY,
      entry: "src/prepare.ts",
      spec: null,
      ...fields,
    });
  }

  test("keeps the archives of any named producer apart and prepares them by their entry", async () => {
    await withRoot(async (root: string): Promise<void> => {
      fs.mkdirSync(path.join(root, "src"), { recursive: true });
      fs.writeFileSync(path.join(root, "src", "prepare.ts"), "export {};\n");
      const cloth: Buffer = createSkinArchiveFixture(
        IDENTITY, 5, undefined, { producer: "cloth" },
      );
      const seen: string[] = [];
      const server: IServer = await startServer(root, {
        prepare: async (request: IPageArchiveRequest) => {
          seen.push(request.entry);
          fs.writeFileSync(request.output, cloth);
          return { success: true, identity: IDENTITY, bytes: cloth.length };
        },
      });
      try {
        const headers = writeHeaders(server.port);
        const base: string = "/__automovie/archive";
        const target: string = `${base}/cloth/${HASH}`;
        const unsigned: IReply = await server.request("PUT", target, {
          headers, body: ARCHIVE,
        });
        assert.equal(unsigned.status, 400);
        const prepared: IReply = await server.request("POST", `${base}/cloth/prepare`, {
          headers, body: prepareBody({}),
        });
        assert.equal(prepared.status, 200, prepared.body.toString());
        assert.deepEqual(seen, [path.join(root, "src", "prepare.ts")]);
        assert.deepEqual((await server.request("GET", target)).body, cloth);
        assert.deepEqual(
          fs.readFileSync(
            resolvePageArchive(
              archiveStore(root), "cloth", HASH, SDK,
            ).file,
          ),
          cloth,
        );

        // An archive under another name of the same store.
        assert.equal((await server.request("GET", PATH)).status, 204);
        assert.equal(
          (await server.request("PUT", PATH, {
            headers, body: ARCHIVE,
          })).status,
          204,
        );
        assert.deepEqual((await server.request("GET", PATH)).body, ARCHIVE);
        for (const name of ["Cloth", "cloth_bake", "%2e%2e"])
          assert.equal(
            (await server.request("GET", `${base}/${name}/${HASH}`)).status,
            403,
            name,
          );
      } finally {
        await server.close();
      }
    });
  });

  describe("archive GET and PUT", () => {
    test("a missing archive answers 204 and a stored one serves its bytes", async () => {
      await withRoot(async (root: string): Promise<void> => {
        const server: IServer = await startServer(root);
        try {
          const miss: IReply = await server.request("GET", PATH);
          assert.equal(miss.status, 204);
          writeStoreFile(root, ARCHIVE);
          const texts = vi.spyOn(fsDefault, "readFileSync");
          syncBuiltinESMExports();
          const hit: IReply = await server.request("GET", PATH);
          assert.equal(hit.status, 200);
          assert.equal(hit.headers["content-type"], "application/octet-stream");
          assert.deepEqual(hit.body, ARCHIVE);
          // The server read where its archives lie when it started.
          assert.deepEqual(texts.mock.calls.filter(([file]): boolean => String(file).endsWith("package.json")), []);
        } finally {
          await server.close();
        }
      });
    });

    test("an archive outside the byte budget is refused by size", async () => {
      await withRoot(async (root: string): Promise<void> => {
        writeStoreFile(root, Buffer.alloc(39, 1));
        const server: IServer = await startServer(root);
        try {
          const reply: IReply = await server.request("GET", PATH);
          assert.equal(reply.status, 204);
          assert.equal(reply.headers["x-automovie-archive-refusal"], "size");
        } finally {
          await server.close();
        }
      });
    });

    test("a directory at the archive key path is refused cleanly and never short-circuits POST /prepare", async () => {
      await withRoot(async (root: string): Promise<void> => {
        fs.mkdirSync(path.join(root, "src"), { recursive: true });
        fs.writeFileSync(path.join(root, "src", "prepare.ts"), "export {};\n");
        fs.mkdirSync(storeFile(root), { recursive: true });
        let prepareCalls: number = 0;
        const server: IServer = await startServer(root, {
          prepare: async (): Promise<{
            success: false;
            type: "run";
            message: string;
          }> => {
            ++prepareCalls;
            return {
              success: false,
              type: "run",
              message: "directory collision reached runner",
            };
          },
        });
        try {
          const getReply: IReply = await server.request("GET", PATH);
          assert.equal(getReply.status, 204);
          assert.equal(getReply.headers["x-automovie-archive-refusal"], "size");
          const prepareReply: IReply = await server.request("POST", PREPARE, {
            headers: writeHeaders(server.port),
            body: prepareBody({}),
          });
          assert.equal(prepareReply.status, 500);
          assert.equal(prepareCalls, 1);
        } finally {
          await server.close();
        }
      });
    });

    test("a foreign host, a cross-site fetch or a malformed address answers 403", async () => {
      await withRoot(async (root: string): Promise<void> => {
        writeStoreFile(root, ARCHIVE);
        const server: IServer = await startServer(root);
        try {
          const foreign: IReply = await server.request("GET", PATH, {
            headers: { host: "127.0.0.1:1" },
          });
          assert.equal(foreign.status, 403);
          const crossSite: IReply = await server.request("GET", PATH, {
            headers: { "sec-fetch-site": "cross-site" },
          });
          assert.equal(crossSite.status, 403);
          for (const target of [
            `/__automovie/archive/skin/v1/${HASH}`,
            `/__automovie/archive/skin/${"a".repeat(63)}`,
            `/__automovie/archive/skin/${"A".repeat(64)}`,
          ]) {
            const reply: IReply = await server.request("GET", target);
            assert.equal(reply.status, 403, target);
          }
        } finally {
          await server.close();
        }
      });
    });

    test("PUT requires the page's origin, refuses bad lengths and replaces atomically", async () => {
      await withRoot(async (root: string): Promise<void> => {
        const server: IServer = await startServer(root);
        try {
          const noOrigin: IReply = await server.request("PUT", PATH, {
            body: ARCHIVE,
          });
          assert.equal(noOrigin.status, 403);
          const short: IReply = await server.request("PUT", PATH, {
            headers: writeHeaders(server.port),
            body: Buffer.alloc(39, 1),
          });
          assert.equal(short.status, 413);
          const stored: IReply = await server.request("PUT", PATH, {
            headers: writeHeaders(server.port),
            body: ARCHIVE,
          });
          assert.equal(stored.status, 204);
          assert.deepEqual(fs.readFileSync(storeFile(root)), ARCHIVE);
          const replacement: Buffer = createSkinArchiveFixture(IDENTITY, 9);
          const replaced: IReply = await server.request("PUT", PATH, {
            headers: writeHeaders(server.port),
            body: replacement,
          });
          assert.equal(replaced.status, 204);
          assert.deepEqual(fs.readFileSync(storeFile(root)), replacement);
        } finally {
          await server.close();
        }
      });
    });

    test("an interrupted upload leaves the previous complete archive available", async () => {
      await withRoot(async (root: string): Promise<void> => {
        const received = barrier();
        const closed = barrier();
        const server: IServer = await startServer(root, {}, (response) => {
          if (response.req.headers["content-length"] === "100") {
            response.once("close", closed.resolve);
          }
        });
        try {
          const stored: IReply = await server.request("PUT", PATH, {
            headers: writeHeaders(server.port),
            body: ARCHIVE,
          });
          assert.equal(stored.status, 204);
          // Wait for the real staged write, without consuming the request
          // before the host installs its pipeline.
          const create = fsDefault.createWriteStream;
          let staged = "";
          vi.spyOn(fsDefault, "createWriteStream").mockImplementation((file, options) => {
            const stream = create(file, {
              ...(typeof options === "object" ? options : {}),
              highWaterMark: 1,
            });
            staged = String(file);
            stream.on("drain", () => { if (stream.bytesWritten === 10) received.resolve(); });
            return stream;
          });
          syncBuiltinESMExports();
          // Claim one hundred bytes, deliver ten and destroy the socket.
          const socket: net.Socket = net.connect(server.port, "127.0.0.1");
          await new Promise<void>((resolve: () => void): void => {
            socket.once("connect", resolve);
          });
          socket.write(
            `PUT ${PATH} HTTP/1.1\r\nhost: 127.0.0.1:${server.port}\r\nsec-fetch-site: same-origin\r\norigin: http://127.0.0.1:${server.port}\r\ncontent-length: 100\r\nconnection: close\r\n\r\n`,
          );
          socket.write(Buffer.alloc(10, 3));
          await received.promise;
          try {
            assert.deepEqual(fs.readFileSync(staged), Buffer.alloc(10, 3));
          } finally {
            socket.destroy();
          }
          await closed.promise;
          assert.deepEqual(fs.readFileSync(storeFile(root)), ARCHIVE);
          const hit: IReply = await server.request("GET", PATH);
          assert.equal(hit.status, 200);
          assert.deepEqual(hit.body, ARCHIVE);
          await server.stop();
          assert.equal(fs.existsSync(staged), false);
        } finally {
          await server.close();
        }
      });
    });

    test("other methods answer 405", async () => {
      await withRoot(async (root: string): Promise<void> => {
        const server: IServer = await startServer(root);
        try {
          const reply: IReply = await server.request("DELETE", PATH, {
            headers: writeHeaders(server.port),
          });
          assert.equal(reply.status, 405);
        } finally {
          await server.close();
        }
      });
    });
  });

  describe("POST /prepare validation", () => {
    test("write guards apply: host, site and origin", async () => {
      await withRoot(async (root: string): Promise<void> => {
        fs.mkdirSync(path.join(root, "src"), { recursive: true });
        fs.writeFileSync(path.join(root, "src", "prepare.ts"), "export {};\n");
        const server: IServer = await startServer(root);
        try {
          const body: string = prepareBody({});
          const foreign: IReply = await server.request("POST", PREPARE, {
            headers: { host: "127.0.0.1:1", ...writeHeaders(server.port) },
            body,
          });
          assert.equal(foreign.status, 403);
          const noOrigin: IReply = await server.request("POST", PREPARE, {
            body,
          });
          assert.equal(noOrigin.status, 403);
          const crossSite: IReply = await server.request("POST", PREPARE, {
            headers: {
              "sec-fetch-site": "cross-site",
              ...writeHeaders(server.port),
            },
            body,
          });
          assert.equal(crossSite.status, 403);
          const wrongMethod: IReply = await server.request("GET", PREPARE, {
            headers: writeHeaders(server.port),
          });
          assert.equal(wrongMethod.status, 405);
        } finally {
          await server.close();
        }
      });
    });

    test("a missing, oversized or undecodable body is refused", async () => {
      await withRoot(async (root: string): Promise<void> => {
        fs.mkdirSync(path.join(root, "src"), { recursive: true });
        fs.writeFileSync(path.join(root, "src", "prepare.ts"), "export {};\n");
        const server: IServer = await startServer(root);
        try {
          // A chunked body declares no length.
          const streamed: IReply = await server.request("POST", PREPARE, {
            headers: writeHeaders(server.port),
            body: prepareBody({}),
            contentLength: null,
          });
          assert.equal(streamed.status, 413);
          // Over the one-MiB input budget, refused before the body is read.
          const oversized: IReply = await server.request("POST", PREPARE, {
            headers: writeHeaders(server.port),
            body: prepareBody({}),
            contentLength: PAGE_ARCHIVE_BYTES + 1,
          });
          assert.equal(oversized.status, 413);
          const garbage: IReply = await server.request("POST", PREPARE, {
            headers: writeHeaders(server.port),
            body: "not json",
          });
          assert.equal(garbage.status, 400);
          const array: IReply = await server.request("POST", PREPARE, {
            headers: writeHeaders(server.port),
            body: "[]",
          });
          assert.equal(array.status, 400);
          assert.deepEqual(JSON.parse(garbage.body.toString("utf8")), {
            error: "the preparation request is not JSON",
          });
        } finally {
          await server.close();
        }
      });
    });

    test("each malformed field is refused before any preparation", async () => {
      await withRoot(async (root: string): Promise<void> => {
        fs.mkdirSync(path.join(root, "src"), { recursive: true });
        fs.writeFileSync(path.join(root, "src", "prepare.ts"), "export {};\n");
        let calls: number = 0;
        const server: IServer = await startServer(root, {
          prepare: async (): Promise<never> => {
            calls++;
            throw new Error("must not run");
          },
        });
        try {
          const cases: [string, Record<string, unknown> | string][] = [
            ["no identity", { identity: undefined }],
            ["bad identity", { identity: `sha256:${"z".repeat(64)}` }],
            ["no entry", { entry: undefined }],
            ["empty entry", { entry: "" }],
            ["dot directory entry", { entry: "." }],
            ["directory entry", { entry: "src" }],
            ["no spec", { spec: undefined }],
            ["escaping entry", { entry: "../outside.ts" }],
            ["windows escaping entry", { entry: "..\\outside.ts" }],
          ];
          for (const [name, fields] of cases) {
            const body: string =
              typeof fields === "string"
                ? fields
                : JSON.stringify(
                    Object.fromEntries(
                      Object.entries({
                        identity: IDENTITY,
                        entry: "src/prepare.ts",
                        spec: null,
                        ...fields,
                      }).filter(([, value]) => value !== undefined),
                    ),
                  );
            const reply: IReply = await server.request("POST", PREPARE, {
              headers: writeHeaders(server.port),
              body,
            });
            assert.equal(reply.status, 400, name);
          }
          assert.equal(calls, 0);
        } finally {
          await server.close();
        }
      });
    });
  });

  describe("POST /prepare outcomes", () => {
    test(
      "a cold preparation publishes a verified archive before answering, and a repeat hits",
      async () => {
        await withRoot(async (root: string): Promise<void> => {
          fs.mkdirSync(path.join(root, "src"), { recursive: true });
          fs.writeFileSync(path.join(root, "src", "prepare.ts"), "export {};\n");
          let calls: number = 0;
          const server: IServer = await startServer(root, {
            prepare: async (request: IPageArchiveRequest) => {
              calls++;
              assert.equal(
                request.entry,
                path.resolve(root, "src/prepare.ts"),
              );
              fs.writeFileSync(request.output, ARCHIVE);
              return {
                success: true as const,
                identity: IDENTITY,
                bytes: ARCHIVE.byteLength,
              };
            },
          });
          try {
            const cold: IReply = await server.request("POST", PREPARE, {
              headers: writeHeaders(server.port),
              body: prepareBody({ spec: { resolution: 2 } }),
            });
            assert.equal(cold.status, 200);
            assert.deepEqual(JSON.parse(cold.body.toString("utf8")), {
              identity: IDENTITY,
              bytes: ARCHIVE.byteLength,
              source: "prepared",
            });
            assert.equal(calls, 1);
            assert.deepEqual(fs.readFileSync(storeFile(root)), ARCHIVE);
            // A GET serves what preparation published.
            const served: IReply = await server.request("GET", PATH);
            assert.equal(served.status, 200);
            assert.deepEqual(served.body, ARCHIVE);
            // A repeat preparation request hits the store: no second run.
            const repeat: IReply = await server.request("POST", PREPARE, {
              headers: writeHeaders(server.port),
              body: prepareBody({ spec: { resolution: 2 } }),
            });
            assert.equal(repeat.status, 200);
            assert.deepEqual(JSON.parse(repeat.body.toString("utf8")), {
              identity: IDENTITY,
              bytes: ARCHIVE.byteLength,
              source: "hit",
            });
            assert.equal(calls, 1);
          } finally {
            await server.close();
          }
        });
      },
    );

    test("a stored archive short-circuits preparation entirely", async () => {
      await withRoot(async (root: string): Promise<void> => {
        fs.mkdirSync(path.join(root, "src"), { recursive: true });
        fs.writeFileSync(path.join(root, "src", "prepare.ts"), "export {};\n");
        writeStoreFile(root, ARCHIVE);
        let calls: number = 0;
        const server: IServer = await startServer(root, {
          prepare: async (): Promise<never> => {
            calls++;
            throw new Error("must not run");
          },
        });
        try {
          const reply: IReply = await server.request("POST", PREPARE, {
            headers: writeHeaders(server.port),
            body: prepareBody({}),
          });
          assert.equal(reply.status, 200);
          assert.deepEqual(JSON.parse(reply.body.toString("utf8")), {
            identity: IDENTITY,
            bytes: ARCHIVE.byteLength,
            source: "hit",
          });
          assert.equal(calls, 0);
        } finally {
          await server.close();
        }
      });
    });

    test("a failed preparation stores nothing and answers a failure the page can fall back from", async () => {
      await withRoot(async (root: string): Promise<void> => {
        fs.mkdirSync(path.join(root, "src"), { recursive: true });
        fs.writeFileSync(path.join(root, "src", "prepare.ts"), "export {};\n");
        const server: IServer = await startServer(root, {
          prepare: async () => ({
            success: false as const,
            type: "run" as const,
            message: "preparation exited with 1",
          }),
        });
        try {
          const reply: IReply = await server.request("POST", PREPARE, {
            headers: writeHeaders(server.port),
            body: prepareBody({}),
          });
          assert.equal(reply.status, 500);
          const failure = JSON.parse(reply.body.toString("utf8")) as Record<
            string,
            unknown
          >;
          assert.match(failure.error as string, /exited with 1/u);
          assert.equal(fs.existsSync(storeFile(root)), false);
          const miss: IReply = await server.request("GET", PATH);
          assert.equal(miss.status, 204);
        } finally {
          await server.close();
        }
      });
    });

    test("a host without a usable prepare entry answers 501", async () => {
      await withRoot(async (root: string): Promise<void> => {
        fs.mkdirSync(path.join(root, "src"), { recursive: true });
        fs.writeFileSync(path.join(root, "src", "prepare.ts"), "export {};\n");
        const server: IServer = await startServer(root, {
          prepare: async () => ({
            success: false as const,
            type: "build" as const,
            message: 'No matching export for import "prepareArchive"',
          }),
        });
        try {
          const reply: IReply = await server.request("POST", PREPARE, {
            headers: writeHeaders(server.port),
            body: prepareBody({}),
          });
          assert.equal(reply.status, 501);
          const failure = JSON.parse(reply.body.toString("utf8")) as Record<
            string,
            unknown
          >;
          assert.match(failure.error as string, /No matching export/u);
          assert.equal(fs.existsSync(storeFile(root)), false);
        } finally {
          await server.close();
        }
      });
    });

    test("a failed preparation tells the page and the command its subject, stage and message", async () => {
      await withRoot(async (root: string): Promise<void> => {
        fs.mkdirSync(path.join(root, "src"), { recursive: true });
        fs.writeFileSync(path.join(root, "src", "prepare.ts"), "export {};\n");
        const told: string[] = [];
        const outcomes: IPageArchiveOutcome[] = [
          { success: false, type: "build", message: "No matching export" },
          { success: false, type: "run", stage: "exit", message: "exited with 1: too thin" },
          // The runner claims an archive that it never wrote.
          { success: true, identity: IDENTITY, bytes: ARCHIVE.byteLength },
        ];
        const server: IServer = await startServer(root, {
          prepare: async () => outcomes.shift()!,
          stderr: (line: string): void => {
            told.push(line);
          },
        });
        const ask = async (fields: Record<string, unknown>): Promise<Record<string, unknown>> =>
          JSON.parse(
            (
              await server.request("POST", PREPARE, {
                headers: writeHeaders(server.port),
                body: prepareBody(fields),
              })
            ).body.toString("utf8"),
          ) as Record<string, unknown>;
        try {
          assert.deepEqual(await ask({ subject: "hero" }), {
            subject: "hero",
            stage: "build",
            error: "No matching export",
          });
          // Without a name the entry tells which preparation it was.
          assert.deepEqual(await ask({}), {
            subject: "src/prepare.ts",
            stage: "exit",
            error: "exited with 1: too thin",
          });
          assert.equal((await ask({ subject: "hero" })).stage, "store");
          assert.equal(told.length, 3);
          assert.equal(
            told[0],
            "The skin archive of hero was not prepared. Its build failed: No matching export\n",
          );
          assert.match(told[1]!, /of src\/prepare\.ts .*exit failed: exited with 1: too thin/u);
          assert.match((await ask({ subject: 1 })).error as string, /names no subject/u);
        } finally {
          await server.close();
        }
      });
    });

    test("a preparation reporting another identity is refused and stores nothing", async () => {
      await withRoot(async (root: string): Promise<void> => {
        fs.mkdirSync(path.join(root, "src"), { recursive: true });
        fs.writeFileSync(path.join(root, "src", "prepare.ts"), "export {};\n");
        const other: string = `sha256:${"b".repeat(64)}`;
        const server: IServer = await startServer(root, {
          prepare: async (request: IPageArchiveRequest) => {
            fs.writeFileSync(request.output, ARCHIVE);
            return {
              success: true as const,
              identity: other,
              bytes: ARCHIVE.byteLength,
            };
          },
        });
        try {
          const reply: IReply = await server.request("POST", PREPARE, {
            headers: writeHeaders(server.port),
            body: prepareBody({}),
          });
          assert.equal(reply.status, 500);
          assert.match(
            (JSON.parse(reply.body.toString("utf8")) as Record<string, unknown>)
              .error as string,
            /reported identity sha256:bbbb/u,
          );
          assert.equal(fs.existsSync(storeFile(root)), false);
          assert.equal(fs.existsSync(storeFile(root, "b".repeat(64))), false);
        } finally {
          await server.close();
        }
      });
    });

    test("a prepared archive outside the byte budget is removed and refused", async () => {
      await withRoot(async (root: string): Promise<void> => {
        fs.mkdirSync(path.join(root, "src"), { recursive: true });
        fs.writeFileSync(path.join(root, "src", "prepare.ts"), "export {};\n");
        const server: IServer = await startServer(root, {
          prepare: async (request: IPageArchiveRequest) => {
            fs.writeFileSync(request.output, Buffer.alloc(39, 1));
            return {
              success: true as const,
              identity: IDENTITY,
              bytes: 39,
            };
          },
        });
        try {
          const reply: IReply = await server.request("POST", PREPARE, {
            headers: writeHeaders(server.port),
            body: prepareBody({}),
          });
          assert.equal(reply.status, 500);
          assert.match(
            (JSON.parse(reply.body.toString("utf8")) as Record<string, unknown>)
              .error as string,
            /outside the store's budget/u,
          );
          assert.equal(fs.existsSync(storeFile(root)), false);
        } finally {
          await server.close();
        }
      });
    });
  });

  describe("POST /prepare concurrency", () => {
    test("shutdown drains the active stager without publishing late success", async (): Promise<void> => {
      await withRoot(async (root: string): Promise<void> => {
        fs.mkdirSync(path.join(root, "src"));
        fs.writeFileSync(path.join(root, "src", "prepare.ts"), "export {};\n");
        let cancelled: boolean = false;
        let start!: () => void;
        let release!: () => void;
        const started: Promise<void> = new Promise<void>((resolve: () => void): void => {
          start = resolve;
        });
        const gate: Promise<void> = new Promise<void>((resolve: () => void): void => {
          release = resolve;
        });
        const server: IServer = await startServer(root, {
          prepare: async (request: IPageArchiveRequest) => {
            fs.writeFileSync(request.output, ARCHIVE);
            start();
            await gate;
            cancelled = request.signal?.aborted === true;
            return { success: true as const, identity: IDENTITY, bytes: ARCHIVE.byteLength };
          },
        });
        try {
          const post = (): Promise<IReply> => server.request("POST", PREPARE, {
            headers: writeHeaders(server.port),
            body: prepareBody({}),
          });
          const active: Promise<IReply> = post();
          await started;
          const closing: Promise<void> = server.stop();
          assert.equal(server.stop(), closing);
          release();
          await closing;
          assert.equal((await active).status, 503);
          assert.ok(cancelled);
          assert.deepEqual(fs.readdirSync(path.dirname(storeFile(root))), []);
          assert.equal((await post()).status, 503);
        } finally {
          release();
          await server.close();
        }
      });
    });

    test("concurrent closes share the failure of a single hold release", async () => {
      await withRoot(async (root) => {
        const server = await startServer(root);
        const remove = fsPromises.rm;
        const failure = new Error("cannot release record");
        let attempts = 0;
        try {
          const result = await server.request("PUT", PATH, {
            headers: writeHeaders(server.port), body: ARCHIVE,
          });
          assert.equal(result.status, 204);
          vi.spyOn(fsPromises, "rm").mockImplementation(async (file, options) => {
            if (String(file).includes("archive-use")) {
              ++attempts;
              throw failure;
            }
            return remove(file, options);
          });
          syncBuiltinESMExports();
          const results = await Promise.allSettled([server.stop(), server.stop()]);
          assert.deepEqual(results, [failure, failure].map((reason) => ({ status: "rejected", reason })));
          assert.equal(attempts, 1);
          assert.deepEqual(fs.readFileSync(storeFile(root)), ARCHIVE);
        } finally {
          vi.restoreAllMocks();
          syncBuiltinESMExports();
          await assert.rejects(server.close(), (error) => error === failure);
          assert.equal(attempts, 1);
        }
      });
    });

    test("identical in-flight preparations share one run", async () => {
      await withRoot(async (root: string): Promise<void> => {
        fs.mkdirSync(path.join(root, "src"), { recursive: true });
        fs.writeFileSync(path.join(root, "src", "prepare.ts"), "export {};\n");
        let calls: number = 0;
        const gate = barrier();
        const started = barrier();
        const queued = [barrier(), barrier()];
        const server: IServer = await startServer(root, {
          prepare: async (request: IPageArchiveRequest) => {
            calls++;
            started.resolve();
            await gate.promise;
            fs.writeFileSync(request.output, ARCHIVE);
            return {
              success: true as const,
              identity: IDENTITY,
              bytes: ARCHIVE.byteLength,
            };
          },
        }, observeQueue(queued));
        try {
          const first: Promise<IReply> = server.request("POST", PREPARE, {
            headers: writeHeaders(server.port),
            body: prepareBody({}),
          });
          const second: Promise<IReply> = server.request("POST", PREPARE, {
            headers: writeHeaders(server.port),
            body: prepareBody({}),
          });
          await Promise.all([started.promise, ...queued.map((item) => item.promise)]);
          gate.resolve();
          const [a, b]: IReply[] = await Promise.all([first, second]);
          assert.equal(a.status, 200);
          assert.equal(b.status, 200);
          for (const reply of [a, b])
            assert.deepEqual(JSON.parse(reply.body.toString()), {
              identity: IDENTITY, bytes: ARCHIVE.length, source: "prepared",
            });
          assert.deepEqual(fs.readFileSync(storeFile(root)), ARCHIVE);
          assert.equal(calls, 1);
        } finally {
          gate.resolve();
          await server.stop();
          await server.close();
        }
      });
    });

    test("distinct preparations never run at once", async () => {
      await withRoot(async (root: string): Promise<void> => {
        fs.mkdirSync(path.join(root, "src"), { recursive: true });
        fs.writeFileSync(path.join(root, "src", "prepare.ts"), "export {};\n");
        // Like a real entry, the fake derives the identity from the spec.
        const identityOf = (spec: unknown): string =>
          `sha256:${createHash("sha256")
            .update(JSON.stringify(spec ?? null))
            .digest("hex")}`;
        const specA = { subject: "a" };
        const specB = { subject: "b" };
        let concurrent: number = 0;
        let concurrentMax: number = 0;
        const gate = barrier();
        const started = barrier();
        const queued = [barrier(), barrier()];
        const server: IServer = await startServer(root, {
          prepare: async (request: IPageArchiveRequest) => {
            concurrent++;
            concurrentMax = Math.max(concurrentMax, concurrent);
            try {
              started.resolve();
              await gate.promise;
              const identity: string = identityOf(request.spec);
              fs.writeFileSync(request.output, createSkinArchiveFixture(identity));
              return {
                success: true as const,
                identity,
                bytes: ARCHIVE.byteLength,
              };
            } finally {
              concurrent--;
            }
          },
        }, observeQueue(queued));
        try {
          const first: Promise<IReply> = server.request("POST", PREPARE, {
            headers: writeHeaders(server.port),
            body: prepareBody({ identity: identityOf(specA), spec: specA }),
          });
          await started.promise;
          const second: Promise<IReply> = server.request("POST", PREPARE, {
            headers: writeHeaders(server.port),
            body: prepareBody({ identity: identityOf(specB), spec: specB }),
          });
          await queued[1]!.promise;
          gate.resolve();
          const [a, b]: IReply[] = await Promise.all([first, second]);
          assert.equal(a.status, 200);
          assert.equal(b.status, 200);
          for (const [reply, spec] of [[a, specA], [b, specB]] as const) {
            const identity = identityOf(spec);
            const bytes = createSkinArchiveFixture(identity);
            assert.deepEqual(JSON.parse(reply.body.toString()), {
              identity, bytes: bytes.length, source: "prepared",
            });
            assert.deepEqual(fs.readFileSync(storeFile(root, identity.slice(7))), bytes);
          }
          assert.equal(concurrentMax, 1);
        } finally {
          gate.resolve();
          await server.stop();
          await server.close();
        }
      });
    });

    test("a replace: true recovery request does not coalesce onto a queued replace: false request", async () => {
      await withRoot(async (root: string): Promise<void> => {
        fs.mkdirSync(path.join(root, "src"), { recursive: true });
        fs.writeFileSync(path.join(root, "src", "prepare.ts"), "export {};\n");
        const otherHash: string = "c".repeat(64);
        const otherIdentity: string = `sha256:${otherHash}`;
        const damaged: Buffer = Buffer.alloc(64, 3);
        const repaired: Buffer = createSkinArchiveFixture(IDENTITY, 9);
        const started = barrier();
        const queued = [barrier(), barrier(), barrier()];
        let releaseBlocker: (() => void) | undefined;
        const blocker: Promise<void> = new Promise<void>(
          (resolve: () => void): void => {
            releaseBlocker = resolve;
          },
        );
        let targetPrepareCalls: number = 0;
        const reported: string[] = [];
        const server: IServer = await startServer(root, {
          stderr: (line: string): void => { reported.push(line); },
          prepare: async (request: IPageArchiveRequest) => {
            const specRecord = request.spec as { kind?: string };
            if (specRecord.kind === "blocker") {
              started.resolve();
              await blocker;
              fs.writeFileSync(
                request.output,
                createSkinArchiveFixture(otherIdentity),
              );
              return {
                success: true as const,
                identity: otherIdentity,
                bytes: ARCHIVE.byteLength,
              };
            }
            targetPrepareCalls++;
            fs.writeFileSync(request.output, repaired);
            return {
              success: true as const,
              identity: IDENTITY,
              bytes: repaired.byteLength,
            };
          },
        }, observeQueue(queued));
        try {
          // Hold the server's serial preparation queue with an unrelated key.
          const first: Promise<IReply> = server.request("POST", PREPARE, {
            headers: writeHeaders(server.port),
            body: prepareBody({
              identity: otherIdentity,
              spec: { kind: "blocker" },
            }),
          });
          await started.promise;
          // Queue a non-replacing request for IDENTITY while no file exists yet.
          const nonReplacing: Promise<IReply> = server.request("POST", PREPARE, {
            headers: writeHeaders(server.port),
            body: prepareBody({ spec: { kind: "target" } }),
          });
          await queued[1]!.promise;
          // A corrupt file appears on disk before the queued non-replacing run starts;
          // a concurrent replace: true recovery request must NOT coalesce onto it.
          writeStoreFile(root, damaged);
          const replacing: Promise<IReply> = server.request("POST", PREPARE, {
            headers: writeHeaders(server.port),
            body: prepareBody({ spec: { kind: "target" }, replace: true }),
          });
          await queued[2]!.promise;
          releaseBlocker!();
          const [blockerReply, fillReply, replaceReply]: IReply[] =
            await Promise.all([first, nonReplacing, replacing]);
          assert.equal(blockerReply.status, 200);
          assert.equal(fillReply.status, 200);
          assert.equal(replaceReply.status, 200);
          for (const [reply, identity, bytes] of [
            [blockerReply, otherIdentity, ARCHIVE.length],
            [fillReply, IDENTITY, repaired.length],
            [replaceReply, IDENTITY, repaired.length],
          ] as const)
            assert.deepEqual(JSON.parse(reply.body.toString()), {
              identity, bytes, source: "prepared",
            });
          // One normal rebuild after the damaged file and one forced replacement.
          assert.equal(targetPrepareCalls, 2);
          assert.ok(reported.some((line: string): boolean => /damaged/u.test(line)));
          assert.deepEqual(fs.readFileSync(storeFile(root)), repaired);
        } finally {
          releaseBlocker?.();
          try {
            await server.stop();
          } finally {
            await server.close();
          }
        }
      });
    });
  });

  describe("host reuse", () => {
    test("overlapping cold GETs read one generation once", async () => {
      await withRoot(async (root) => {
        writeStoreFile(root, ARCHIVE);
        const archives = createPageArchiveMemory(ARCHIVE.length);
        const arrived = barrier();
        const opened = barrier();
        const read = archives.read;
        let seen: number = 0;
        vi.spyOn(archives, "read").mockImplementation((key, generation) => {
          if (generation !== undefined && ++seen === 4) arrived.resolve();
          return read(key, generation);
        });
        const open = fsPromises.open;
        let opens: number = 0;
        const lengths: number[] = [];
        vi.spyOn(fsPromises, "open").mockImplementation(async (...args) => {
          const handle = await open(...args);
          if (args[0] !== storeFile(root)) return handle;
          ++opens;
          opened.resolve();
          await arrived.promise;
          const readBytes = handle.read.bind(handle);
          vi.spyOn(handle, "read").mockImplementation((async (
            buffer: Uint8Array, offset: number, length: number, position: number,
          ) => {
            const result = await readBytes(buffer, offset, length, position);
            lengths.push(result.bytesRead);
            return result;
          }) as typeof handle.read);
          return handle;
        });
        syncBuiltinESMExports();
        let first: http.ServerResponse | undefined;
        const server = await startServer(root, { archives }, (res) => { first ??= res; });
        try {
          const disconnected = assert.rejects(server.request("GET", PATH), { code: "ECONNRESET" });
          await opened.promise;
          const peers = Array.from({ length: 3 }, () => server.request("GET", PATH));
          await arrived.promise;
          first!.destroy();
          const answers = await Promise.all(peers);
          await disconnected;
          for (const answer of answers) {
            assert.equal(answer.status, 200);
            assert.deepEqual(answer.body, ARCHIVE);
          }
          assert.equal(opens, 1);
          assert.deepEqual(lengths, [ARCHIVE.length]);
          assert.deepEqual(archives.read(storeFile(root)), ARCHIVE);
        } finally {
          arrived.resolve();
          await server.stop();
          await server.close();
        }
      });
    });

    test("a blocked GET retains its slot until disconnect and shutdown cancels queued reads", async () => {
      await withRoot(async (root) => {
        const keys = ["1", "2", "3", "4", "5", "6"].map((digit) => digit.repeat(64));
        for (const key of keys) writeStoreFile(root, createSkinArchiveFixture("sha256:" + key), key);
        const archives = createPageArchiveMemory(6 * ARCHIVE.length);
        const writers: http.ServerResponse[] = [];
        const full = barrier();
        const fifth = barrier();
        const resumed = barrier();
        const sixth = barrier();
        const fits = archives.fits;
        vi.spyOn(archives, "fits").mockImplementation((file, size, generation) => {
          if (file === storeFile(root, keys[4])) fifth.resolve();
          if (file === storeFile(root, keys[5])) sixth.resolve();
          return fits(file, size, generation);
        });
        const starts = vi.spyOn(archives, "fill");
        const server = await startServer(root, { archives }, (res) => {
          if (writers.length >= 5) return;
          vi.spyOn(res, "end").mockImplementation(() => {
            assert.equal(res.statusCode, 200);
            assert.equal(Number(res.getHeader("Content-Length")), ARCHIVE.length);
            writers.push(res);
            if (writers.length === 4) full.resolve();
            if (writers.length === 5) resumed.resolve();
            return res;
          });
        });
        const get = (key: string) => server.request("GET", PATH.replace(HASH, key));
        try {
          const blocked = keys.slice(0, 4).map((key) =>
            assert.rejects(get(key), { code: "ECONNRESET" }),
          );
          await full.promise;
          const next = assert.rejects(get(keys[4]!), { code: "ECONNRESET" });
          await fifth.promise;
          await Promise.resolve();
          assert.equal(starts.mock.calls.length, 4);
          writers[0]!.destroy();
          await resumed.promise;
          assert.equal(starts.mock.calls.length, 5);
          const queued = get(keys[5]!);
          await sixth.promise;
          await Promise.resolve();
          await server.stop();
          assert.equal((await queued).status, 503);
          await Promise.all([...blocked, next]);
          assert.equal(starts.mock.calls.length, 5);
        } finally {
          for (const res of writers) res.destroy();
          await server.close();
        }
      });
    });

    test("an uncacheable GET streams bounded chunks without a whole read", async () => {
      await withRoot(async (root) => {
        const payload = Buffer.alloc(200_001 - 32, 37);
        ARCHIVE.copy(payload, 0, 0, ARCHIVE.length - 32);
        const source = Buffer.concat([payload, createHash("sha256").update(payload).digest()]);
        assert.equal(source.length, 200_001);
        writeStoreFile(root, source);
        const archives = createPageArchiveMemory(source.length - 1);
        const open = fsPromises.open;
        let whole: number = 0;
        const chunks: number[] = [];
        const buffers = new Set<ArrayBufferLike>();
        vi.spyOn(fsPromises, "open").mockImplementation(async (...args) => {
          const handle = await open(...args);
          if (args[0] === storeFile(root)) {
            const readFile = handle.readFile.bind(handle);
            vi.spyOn(handle, "readFile").mockImplementation(((...options: Parameters<typeof readFile>) => {
              ++whole;
              return readFile(...options);
            }) as typeof readFile);
          }
          return handle;
        });
        syncBuiltinESMExports();
        const server = await startServer(root, { archives }, (res) => {
          const write = res.write.bind(res);
          vi.spyOn(res, "write").mockImplementation(((chunk: Buffer, ...rest: unknown[]) => {
            chunks.push(chunk.length);
            buffers.add(chunk.buffer);
            return Reflect.apply(write, res, [chunk, ...rest]);
          }) as typeof write);
        });
        try {
          assert.deepEqual((await server.request("GET", PATH)).body, source);
          assert.equal(whole, 0);
          assert.equal(buffers.size, 1);
          assert.ok(chunks.length > 1 && Math.max(...chunks) <= 64 * 1024);
          assert.equal(chunks.reduce((sum, length) => sum + length, 0), source.length);
          assert.equal(archives.read(storeFile(root)), undefined);
        } finally {
          await server.stop();
          await server.close();
        }
      });
    });

    test("an edit outside the program that an entry bundles keeps its archive, and one inside it does not", async (): Promise<void> => {
      await withRoot(async (root: string): Promise<void> => {
        linkEsbuild(root);
        fs.mkdirSync(path.join(root, "src"));
        fs.writeFileSync(path.join(root, "src", "shape.ts"), "export const SIZE = 1;\n");
        fs.writeFileSync(
          path.join(root, "src", "prepare.ts"),
          'import { SIZE } from "./shape";\nexport const prepareArchive = () => SIZE;\n',
        );
        let sdk: string = "one";
        let runs: number = 0;
        const options: IPageArchivePluginOptions = {
          sdkIdentity: async () => sdk,
          prepare: async (request: IPageArchiveRequest) => {
            ++runs;
            fs.writeFileSync(request.output, ARCHIVE);
            return { success: true as const, identity: IDENTITY, bytes: ARCHIVE.byteLength };
          },
        };
        const ask = async (server: IServer): Promise<unknown> =>
          JSON.parse(
            (await server.request("POST", PREPARE, {
              headers: writeHeaders(server.port), body: prepareBody({}),
            })).body.toString("utf8"),
          ).source;
        const first: IServer = await startServer(root, options);
        try {
          assert.equal(await ask(first), "prepared");
          sdk = "a commit elsewhere";
          assert.equal(await ask(first), "hit");
          assert.deepEqual((await first.request("GET", PATH)).body, ARCHIVE);
          fs.writeFileSync(path.join(root, "src", "shape.ts"), "export const SIZE = 2;\n");
          sdk = "a commit inside";
          assert.equal((await first.request("GET", PATH)).status, 204);
          assert.equal(await ask(first), "prepared");
          fs.writeFileSync(path.join(root, "src", "shape.ts"), "export const SIZE = 1;\n");
          sdk = "the edit taken back";
          assert.equal(await ask(first), "hit");
          assert.equal(runs, 2);
        } finally {
          await first.stop();
          await first.close();
        }
        // The next host names the program by the entry of its first request.
        sdk = "another commit elsewhere";
        const second: IServer = await startServer(root, options);
        try {
          assert.equal(await ask(second), "hit");
          assert.deepEqual((await second.request("GET", PATH)).body, ARCHIVE);
          assert.equal(runs, 2);
        } finally {
          await second.stop();
          await second.close();
        }
      });
    });

    test("an SDK edit misses on disk and in memory even with identical data", async () => {
      await withRoot(async (root: string): Promise<void> => {
        let sdk = SDK;
        const server = await startServer(root, {
          sdkIdentity: async () => sdk,
          archives: createPageArchiveMemory(),
        });
        try {
          assert.equal((await server.request("PUT", PATH, { headers: writeHeaders(server.port), body: ARCHIVE })).status, 204);
          assert.deepEqual((await server.request("GET", PATH)).body, ARCHIVE);
          sdk = "edited";
          assert.equal((await server.request("GET", PATH)).status, 204);
          sdk = SDK;
          assert.deepEqual((await server.request("GET", PATH)).body, ARCHIVE);
        } finally {
          await server.close();
        }
      });
    });

    test("a reused archive is served from memory after its file is gone", async () => {
      await withRoot(async (root: string): Promise<void> => {
        writeStoreFile(root, ARCHIVE);
        const server: IServer = await startServer(root, {
          archives: createPageArchiveMemory(),
        });
        try {
          const first: IReply = await server.request("GET", PATH);
          assert.equal(first.status, 200);
          assert.deepEqual(first.body, ARCHIVE);
          // The disk copy is gone; memory still serves.
          fs.rmSync(storeFile(root));
          const second: IReply = await server.request("GET", PATH);
          assert.equal(second.status, 200);
          assert.deepEqual(second.body, ARCHIVE);
        } finally {
          await server.close();
        }
      });
    });

    test("without reuse a gone file is a miss again", async () => {
      await withRoot(async (root: string): Promise<void> => {
        writeStoreFile(root, ARCHIVE);
        const server: IServer = await startServer(root);
        try {
          const first: IReply = await server.request("GET", PATH);
          assert.equal(first.status, 200);
          fs.rmSync(storeFile(root));
          const second: IReply = await server.request("GET", PATH);
          assert.equal(second.status, 204);
        } finally {
          await server.close();
        }
      });
    });

    test("PUT replacement invalidates stale bytes held in the memory store", async () => {
      await withRoot(async (root: string): Promise<void> => {
        writeStoreFile(root, ARCHIVE);
        const server: IServer = await startServer(root, {
          archives: createPageArchiveMemory(),
        });
        try {
          const first: IReply = await server.request("GET", PATH);
          assert.equal(first.status, 200);
          assert.deepEqual(first.body, ARCHIVE);
          const replacement: Buffer = createSkinArchiveFixture(IDENTITY, 11);
          const put: IReply = await server.request("PUT", PATH, {
            headers: writeHeaders(server.port),
            body: replacement,
          });
          assert.equal(put.status, 204);
          const after: IReply = await server.request("GET", PATH);
          assert.equal(after.status, 200);
          assert.deepEqual(after.body, replacement);
        } finally {
          await server.close();
        }
      });
    });

    test("POST /prepare with replace evicts stale memory bytes and refuses invalid replacements atomically", async () => {
      await withRoot(async (root: string): Promise<void> => {
        fs.mkdirSync(path.join(root, "src"), { recursive: true });
        fs.writeFileSync(path.join(root, "src", "prepare.ts"), "export {};\n");
        writeStoreFile(root, ARCHIVE);
        let mode: "undersize" | "valid" = "undersize";
        const replacement: Buffer = createSkinArchiveFixture(IDENTITY, 13);
        const server: IServer = await startServer(root, {
          archives: createPageArchiveMemory(),
          prepare: async (request: IPageArchiveRequest) => {
            if (mode === "undersize") {
              fs.writeFileSync(request.output, Buffer.alloc(39, 1));
              return { success: true as const, identity: IDENTITY, bytes: 39 };
            }
            fs.writeFileSync(request.output, replacement);
            return {
              success: true as const,
              identity: IDENTITY,
              bytes: replacement.byteLength,
            };
          },
        });
        try {
          const initial: IReply = await server.request("GET", PATH);
          assert.equal(initial.status, 200);
          assert.deepEqual(initial.body, ARCHIVE);
          // An invalid replacement must never clobber the existing archive.
          const badReplace: IReply = await server.request("POST", PREPARE, {
            headers: writeHeaders(server.port),
            body: prepareBody({ replace: true }),
          });
          assert.equal(badReplace.status, 500);
          assert.deepEqual(fs.readFileSync(storeFile(root)), ARCHIVE);
          const preserved: IReply = await server.request("GET", PATH);
          assert.equal(preserved.status, 200);
          assert.deepEqual(preserved.body, ARCHIVE);
          // A valid replacement publishes atomically and evicts the memory store.
          mode = "valid";
          const okReplace: IReply = await server.request("POST", PREPARE, {
            headers: writeHeaders(server.port),
            body: prepareBody({ replace: true }),
          });
          assert.equal(okReplace.status, 200);
          assert.deepEqual(fs.readFileSync(storeFile(root)), replacement);
          const refreshed: IReply = await server.request("GET", PATH);
          assert.equal(refreshed.status, 200);
          assert.deepEqual(refreshed.body, replacement);
        } finally {
          await server.close();
        }
      });
    });
  });

  describe("the production preparation child", () => {
    /** Write an entry into a production with an esbuild, and name the archive of an input. */
    async function childStore(
      root: string,
      source: string,
      spec: unknown,
    ): Promise<{ identity: string; file: string }> {
      linkEsbuild(root);
      const entry: string = path.join(root, "src", "prepare.ts");
      fs.mkdirSync(path.dirname(entry));
      fs.writeFileSync(entry, source);
      const identity: string = digestSpec(spec);
      const program: IPageArchiveProgram = await readPageArchiveProgram(
        root, entry, SDK, createBundleStore<IPageArchiveProgram>().open(SDK, false), true,
      );
      return {
        identity,
        file: resolvePageArchive(archiveStore(root), "skin", identity.slice("sha256:".length), program.identity).file,
      };
    }

    test("bundles the entry, stores what the child of that bundle prepared and serves it", async () => {
      await withRoot(async (root: string): Promise<void> => {
        const scripts: string[] = playChildren();
        const spec = { subject: "hero", resolution: 3 };
        const source: string = "export const prepareArchive = () => 1;\n";
        const { identity, file } = await childStore(root, source, spec);
        const server: IServer = await startServer(root);
        try {
          const cold: IReply = await server.request("POST", PREPARE, {
            headers: writeHeaders(server.port),
            body: prepareBody({ identity, spec }),
          });
          assert.equal(cold.status, 200, cold.body.toString("utf8"));
          const stored: Buffer = fs.readFileSync(file);
          assert.deepEqual(JSON.parse(cold.body.toString("utf8")), {
            identity,
            bytes: stored.byteLength,
            source: "prepared",
          });
          assert.equal(scripts.length, 1);
          assert.ok(scripts[0]!.startsWith(source));
          const served: IReply = await server.request("GET", `/__automovie/archive/skin/${identity.slice(7)}`);
          assert.equal(served.status, 200);
          assert.deepEqual(served.body, stored);
        } finally {
          await server.close();
        }
      });
    });

    test("a revision identifies a program once, and a replacement identifies it anew", async () => {
      await withRoot(async (root: string): Promise<void> => {
        vi.spyOn(Date, "now").mockReturnValue(Date.now() + 60_000);
        const builds: () => number = linkEsbuild(root);
        const entry: string = path.join(root, "src", "prepare.ts");
        fs.mkdirSync(path.dirname(entry));
        fs.writeFileSync(entry, "export const prepareArchive = () => 1;\n");
        const bundles: IBundleStore<IPageArchiveProgram> = createBundleStore();
        const read = (replace: boolean): Promise<IPageArchiveProgram> =>
          readPageArchiveProgram(root, entry, SDK, bundles.open(SDK, replace), replace);
        const first: IPageArchiveProgram = await read(false);
        // The program that has its identity answers, so its text is not digested again.
        assert.equal(await read(false), first);
        fs.writeFileSync(entry, "export const prepareArchive = () => 2;\n");
        const replaced: IPageArchiveProgram = await read(true);
        assert.notEqual(replaced.identity, first.identity);
        assert.equal(await read(false), replaced);
        assert.equal(builds(), 2);
      });
    });

    test("writes one child script file per program across preparations and removes it on close", async () => {
      await withRoot(async (root: string): Promise<void> => {
        const scripts: string[] = playChildren();
        const specA = { subject: "hero", resolution: 3 };
        const specB = { subject: "hero", resolution: 4 };
        const sourceA: string = "export const prepareArchive = () => 1;\n";
        const { identity: idA } = await childStore(root, sourceA, specA);
        const idB: string = digestSpec(specB);
        const entry: string = path.join(root, "src", "prepare.ts");
        const programsDir: string = readProductionLayout(root).cache("archive-programs");
        const server: IServer = await startServer(root);
        const write = vi.spyOn(fsPromises, "writeFile");
        syncBuiltinESMExports();
        try {
          for (const [identity, spec] of [[idA, specA], [idB, specB]] as const) {
            const reply: IReply = await server.request("POST", PREPARE, {
              headers: writeHeaders(server.port),
              body: prepareBody({ identity, spec }),
            });
            assert.equal(reply.status, 200, reply.body.toString("utf8"));
          }
          const cjsWrites = (): string[] =>
            write.mock.calls
              .map(([target]): string => String(target))
              .filter((target: string): boolean => target.endsWith(".cjs"));
          assert.equal(cjsWrites().length, 1);
          assert.equal(scripts.length, 2);
          // Control: replacing with an edited script writes a second .cjs once.
          fs.writeFileSync(entry, "export const prepareArchive = () => 2;\n");
          const replaced: IReply = await server.request("POST", PREPARE, {
            headers: writeHeaders(server.port),
            body: prepareBody({ identity: idA, spec: specA, replace: true }),
          });
          assert.equal(replaced.status, 200, replaced.body.toString("utf8"));
          assert.equal(cjsWrites().length, 2);
        } finally {
          write.mockRestore();
          syncBuiltinESMExports();
          await server.stop();
          await server.close();
        }
        const remainingCjs: string[] = fs.existsSync(programsDir)
          ? fs.readdirSync(programsDir).filter((name: string): boolean => name.endsWith(".cjs"))
          : [];
        assert.deepEqual(remainingCjs, []);
      });
    });

    test("an entry without a prepare export answers 501 and starts no child", async () => {
      await withRoot(async (root: string): Promise<void> => {
        const scripts: string[] = playChildren();
        const { identity, file } = await childStore(root, "export const nothing = 1;\n", null);
        const server: IServer = await startServer(root);
        try {
          const reply: IReply = await server.request("POST", PREPARE, {
            headers: writeHeaders(server.port),
            body: prepareBody({ identity }),
          });
          assert.equal(reply.status, 501);
          assert.match(
            (JSON.parse(reply.body.toString("utf8")) as Record<string, unknown>)
              .error as string,
            /No matching export/u,
          );
          assert.equal(fs.existsSync(file), false);
          assert.equal(scripts.length, 0);
        } finally {
          await server.close();
        }
      });
    });

    test("resolves package-relative and sibling entries against modulePath while still rejecting root escapes", async () => {
      await withRoot(async (root: string): Promise<void> => {
        const pkgExec: string = path.join(root, "packages", "human", "src", "executable");
        fs.mkdirSync(pkgExec, { recursive: true });
        const subjectPath: string = path.join(pkgExec, "subjects.ts");
        const entryPath: string = path.join(pkgExec, "prepare.ts");
        fs.writeFileSync(subjectPath, "export const subjects = () => ({});\n");
        fs.writeFileSync(entryPath, "export {};\n");
        const seenEntries: string[] = [];
        const server: IServer = await startServer(root, {
          modulePath: subjectPath,
          prepare: async (request: IPageArchiveRequest) => {
            seenEntries.push(request.entry);
            fs.writeFileSync(request.output, ARCHIVE);
            return {
              success: true as const,
              identity: IDENTITY,
              bytes: ARCHIVE.byteLength,
            };
          },
        });
        try {
          const pkgRelative: IReply = await server.request("POST", PREPARE, {
            headers: writeHeaders(server.port),
            body: prepareBody({ entry: "src/executable/prepare.ts" }),
          });
          assert.equal(pkgRelative.status, 200);
          assert.equal(seenEntries[0], entryPath);

          const sibling: IReply = await server.request("POST", PREPARE, {
            headers: writeHeaders(server.port),
            body: prepareBody({ entry: "./prepare.ts", replace: true }),
          });
          assert.equal(sibling.status, 200);
          assert.equal(seenEntries[1], entryPath);

          const windowsSibling: IReply = await server.request("POST", PREPARE, {
            headers: writeHeaders(server.port),
            body: prepareBody({ entry: ".\\prepare.ts", replace: true }),
          });
          assert.equal(windowsSibling.status, 200);
          assert.equal(seenEntries[2], entryPath);

          const parentDirEntry: string = path.join(
            root,
            "packages",
            "human",
            "src",
            "parentPrepare.ts",
          );
          fs.writeFileSync(parentDirEntry, "export {};\n");
          const escapingCases: readonly string[] = [
            "../escape.ts",
            "..\\parentPrepare.ts",
            "./../escape.ts",
            ".\\..\\parentPrepare.ts",
            "src/../../escape.ts",
            "../../../../../outside.ts",
            "..\\..\\..\\..\\..\\outside.ts",
          ];
          for (const badEntry of escapingCases) {
            const refused: IReply = await server.request("POST", PREPARE, {
              headers: writeHeaders(server.port),
              body: prepareBody({
                entry: badEntry,
                replace: true,
              }),
            });
            assert.equal(refused.status, 400, badEntry);
          }
          assert.equal(seenEntries.length, 3);
        } finally {
          await server.close();
        }
      });
    });

    test("rejects symlinked files and directories whose realpath escapes root", async () => {
      await withRoot(async (root: string): Promise<void> => {
        const outside: string = fs.mkdtempSync(
          path.join(os.tmpdir(), "automovie-skin-outside-"),
        );
        try {
          const secretFile: string = path.join(outside, "secret.ts");
          fs.writeFileSync(secretFile, "export {};\n");
          const srcDir: string = path.join(root, "src");
          fs.mkdirSync(srcDir, { recursive: true });
          const subjectPath: string = path.join(srcDir, "subjects.ts");
          fs.writeFileSync(subjectPath, "export const subjects = () => ({});\n");
          const linkedDir: string = path.join(srcDir, "linked");
          fs.symlinkSync(
            outside,
            linkedDir,
            process.platform === "win32" ? "junction" : "dir",
          );
          let hasFileSymlink: boolean = false;
          const linkedFile: string = path.join(srcDir, "secret-link.ts");
          try {
            fs.symlinkSync(secretFile, linkedFile, "file");
            hasFileSymlink = true;
          } catch (error) {
            // Unprivileged Windows hosts without Developer Mode refuse file symlinks.
            if ((error as NodeJS.ErrnoException).code !== "EPERM") throw error;
          }

          let prepareCalls: number = 0;
          const server: IServer = await startServer(root, {
            modulePath: subjectPath,
            prepare: async (): Promise<never> => {
              ++prepareCalls;
              throw new Error("escaping symlink must never reach prepare");
            },
          });
          try {
            for (const entry of [
              "src/linked/secret.ts",
              "src/linked/nonexistent.ts",
              "./linked/secret.ts",
              ...(hasFileSymlink
                ? ["src/secret-link.ts", "./secret-link.ts"]
                : []),
            ]) {
              const reply: IReply = await server.request("POST", PREPARE, {
                headers: writeHeaders(server.port),
                body: prepareBody({ entry }),
              });
              assert.equal(reply.status, 400, entry);
            }
            assert.equal(prepareCalls, 0);
          } finally {
            await server.close();
          }
        } finally {
          fs.rmSync(outside, { recursive: true, force: true });
        }
      });
    });

    test("resolves subpackage esbuild from a monorepo root and bundles once until a replacement", async () => {
      await withRoot(async (monoRoot: string): Promise<void> => {
        vi.spyOn(Date, "now").mockReturnValue(Date.now() + 60_000);
        // Monorepo root has no esbuild or vite; the nested subpackage provides esbuild.
        fs.writeFileSync(
          path.join(monoRoot, "package.json"),
          JSON.stringify({ name: "monorepo-root", private: true }),
        );
        const subPkg: string = path.join(monoRoot, "packages", "sub");
        const subExec: string = path.join(subPkg, "src", "executable");
        fs.mkdirSync(subExec, { recursive: true });
        const builds: () => number = linkEsbuild(subPkg);
        const subjectPath: string = path.join(subExec, "subjects.ts");
        const entryPath: string = path.join(subExec, "prepare.ts");
        fs.writeFileSync(subjectPath, "export const subjects = () => ({});\n");
        fs.writeFileSync(entryPath, "export const prepareArchive = () => 1;\n");
        const scripts: string[] = playChildren();

        const spec = { subject: "monorepo-sub", resolution: 1 };
        const identity: string = digestSpec(spec);
        const observedPrepareEntries: string[] = [];
        const relativeRoot: string = path.relative(process.cwd(), monoRoot);
        const server: IServer = await startServer(relativeRoot, {
          modulePath: path.relative(monoRoot, subjectPath),
          onPrepare: (request: IPageArchiveRequest): void => {
            observedPrepareEntries.push(request.entry);
          },
        });
        try {
          const first: IReply = await server.request("POST", PREPARE, {
            headers: writeHeaders(server.port),
            body: JSON.stringify({
              identity,
              entry: "src/executable/prepare.ts",
              spec,
            }),
          });
          assert.equal(first.status, 200, first.body.toString("utf8"));
          assert.equal(observedPrepareEntries.length, 1);
          assert.equal(observedPrepareEntries[0], entryPath);
          assert.equal(builds(), 1);

          // A second spec takes the same bundle and starts a child of its own.
          const secondSpec = { subject: "monorepo-sub-2", resolution: 2 };
          const secondIdentity: string = digestSpec(secondSpec);
          const second: IReply = await server.request("POST", PREPARE, {
            headers: writeHeaders(server.port),
            body: JSON.stringify({
              identity: secondIdentity,
              entry: "src/executable/prepare.ts",
              spec: secondSpec,
            }),
          });
          assert.equal(second.status, 200, second.body.toString("utf8"));
          assert.equal(observedPrepareEntries.length, 2);
          assert.equal(builds(), 1);

          // Disk short-circuit hit must not invoke the runner (count stays 2).
          const hit: IReply = await server.request("POST", PREPARE, {
            headers: writeHeaders(server.port),
            body: JSON.stringify({
              identity,
              entry: "src/executable/prepare.ts",
              spec,
            }),
          });
          assert.equal(hit.status, 200);
          assert.equal(observedPrepareEntries.length, 2);

          // A replacement bundles the entry again.
          const replaced: IReply = await server.request("POST", PREPARE, {
            headers: writeHeaders(server.port),
            body: JSON.stringify({
              identity,
              entry: "src/executable/prepare.ts",
              spec,
              replace: true,
            }),
          });
          assert.equal(replaced.status, 200, replaced.body.toString("utf8"));
          assert.equal(observedPrepareEntries.length, 3);
          assert.equal(builds(), 2);

          // A preparation whose bundle fails still counts as a real invocation.
          const failSpec = { subject: "monorepo-fail", resolution: 3 };
          const failIdentity: string = digestSpec(failSpec);
          const failed: IReply = await server.request("POST", PREPARE, {
            headers: writeHeaders(server.port),
            body: JSON.stringify({
              identity: failIdentity,
              entry: "src/executable/missing.ts",
              spec: failSpec,
            }),
          });
          assert.equal(failed.status, 501);
          assert.equal(observedPrepareEntries.length, 4);
          assert.equal(scripts.length, 3);
        } finally {
          await server.close();
        }
      });
    });

    test("resolves the installation of an entry once, and searches again after a resolution that failed", async () => {
      await withRoot(async (root: string): Promise<void> => {
        fs.writeFileSync(path.join(root, "package.json"), JSON.stringify({ name: "monorepo-root", private: true }));
        const member: string = path.join(root, "packages", "sub");
        fs.mkdirSync(path.join(member, "src"), { recursive: true });
        fs.writeFileSync(path.join(member, "src", "prepare.ts"), "export const prepareArchive = () => 1;\n");
        playChildren();
        const server: IServer = await startServer(root);
        async function prepare(resolution: number, replace: boolean = false): Promise<number> {
          const spec = { resolution };
          return (await server.request("POST", PREPARE, {
            headers: writeHeaders(server.port),
            body: JSON.stringify({
              identity: digestSpec(spec), entry: "packages/sub/src/prepare.ts", spec, replace,
            }),
          })).status;
        }
        try {
          assert.equal(await prepare(1), 501);
          const builds: () => number = linkEsbuild(member);
          assert.equal(await prepare(1), 200);
          assert.equal(builds(), 1);
          // Without its manifest a second search would pass the member by and find no esbuild.
          fs.rmSync(path.join(member, "package.json"));
          assert.equal(await prepare(2, true), 200);
          assert.equal(builds(), 2);
        } finally {
          await server.close();
        }
      });
    });
  });

  describe("preparations of resolved inputs", (): void => {
    test("distinct bounded HTTP owners cannot join the same child or borrow its usage", async () => {
      await withRoot(async (root) => {
        linkEsbuild(root);
        const started = barrier();
        const admitted = barrier();
        const trials: IAutoMovieCompilerJobRequest.ITrial[] = [];
        const modes: string[] = [];
        let release: (() => void) | undefined;
        const scripts = playChildren(undefined, () => ARCHIVE, (limits, mode, finish) => {
          modes.push(mode);
          const worker = AutoMovieCompiler.createJobTrial(limits, mode);
          worker.debit("retimes", 7);
          if (modes.length > 1) return finish(worker.usage());
          release = () => {
            release = undefined;
            finish(worker.usage());
          };
          started.resolve();
        });
        const server = await startServer(root, {
          beginTrial() {
            const trial = AutoMovieCompiler.createJobTrial({}, "bounded");
            trials.push(trial);
            if (trials.length === 1) return trial;
            return {
              ...trial,
              checkpoint(stage, bytes) {
                trial.checkpoint!(stage, bytes);
                if (stage === "archive admission") admitted.resolve();
              },
            };
          },
        });
        const request = () => server.request("POST", "/__automovie/archive/skin/resolved", {
          headers: writeHeaders(server.port),
          body: JSON.stringify({ preparation: { identity: IDENTITY } }),
        });
        try {
          const first = request();
          await Promise.race([started.promise, first.then((reply) => assert.fail(reply.body.toString()))]);
          const second = request();
          await Promise.race([admitted.promise, second.then((reply) => assert.fail(reply.body.toString()))]);
          release!();
          for (const reply of await Promise.all([first, second])) {
            assert.equal(reply.status, 200, reply.body.toString());
            assert.deepEqual(reply.body, ARCHIVE);
          }
          assert.deepEqual(modes, ["bounded"]);
          assert.equal(scripts.length, 1);
          assert.equal([...trials].length, 2);
          const replay = await request();
          assert.equal(replay.status, 200, replay.body.toString());
          assert.deepEqual(replay.body, ARCHIVE);
          assert.equal(scripts.length, 1);
        } finally {
          release?.();
          await server.close();
        }
        assert.equal(trials.length, 3);
        const [owner, peer, replay] = trials.map((trial) => trial.usage());
        assert.deepEqual([owner!.spent.builds, owner!.spent.retimes, owner!.spent.publications], [1, 7, 1]);
        assert.deepEqual([peer!.spent.joins, peer!.spent.reads, peer!.spent.builds, peer!.spent.retimes], [0, 1, 0, 0]);
        assert.deepEqual([replay!.spent.joins, replay!.spent.reads, replay!.spent.builds, replay!.spent.retimes], [0, 1, 0, 0]);
        for (const result of [peer!, replay!])
          assert.deepEqual([result.spent.verifications, result.spent.publications, result.spent.handouts], [1, 0, 1]);
        for (const trial of trials) {
          const { live, reserved, incomplete, exceeded } = trial.usage();
          assert.deepEqual([live, reserved, incomplete, exceeded], [0, 0, false, null]);
        }
      });
    });

    test("a missing child report of usage disqualifies observation even with a valid HTTP archive", async () => {
      await withRoot(async (root) => {
        linkEsbuild(root);
        const trial = AutoMovieCompiler.createJobTrial({}, "observe");
        const children = playChildren(undefined, () => ARCHIVE);
        const server = await startServer(root, { beginTrial: () => trial });
        try {
          const reply = await server.request("POST", "/__automovie/archive/skin/resolved", {
            headers: writeHeaders(server.port),
            body: JSON.stringify({ preparation: { identity: IDENTITY } }),
          });
          assert.equal(reply.status, 200);
          assert.deepEqual(reply.body, ARCHIVE);
          assert.equal(children.length, 1);
        } finally {
          await server.close();
        }
        const { incomplete, live, reserved } = trial.usage();
        assert.deepEqual([incomplete, live, reserved], [true, 0, 0]);
      });
    });

    test("overlapping resolved responses verify one candidate through the last writer", async () => {
      await withRoot(async (root) => {
        linkEsbuild(root);
        const children = playChildren(undefined, () => ARCHIVE, (limits, mode, finish) => {
          const worker = AutoMovieCompiler.createJobTrial(limits, mode);
          worker.debit("retimes", 3);
          finish(worker.usage());
        });
        const hashes = vi.spyOn(Hash.prototype, "update");
        const waiting = barrier();
        let finish: (() => void) | undefined;
        const trials: IAutoMovieCompilerJobRequest.ITrial[] = [];
        const server = await startServer(root, {
          beginTrial() {
            const trial = AutoMovieCompiler.createJobTrial();
            trials.push(trial);
            return trial;
          },
        }, (res) => {
          if (finish !== undefined) return;
          const end = res.end.bind(res);
          vi.spyOn(res, "end").mockImplementation(((...args: unknown[]) => {
            finish = () => Reflect.apply(end, res, args);
            waiting.resolve();
            return res;
          }) as typeof end);
        });
        const request = () => server.request("POST", "/__automovie/archive/skin/resolved", {
          headers: writeHeaders(server.port),
          body: JSON.stringify({ preparation: { identity: IDENTITY } }),
        });
        const verified = (): number => hashes.mock.calls.filter(([data]: readonly unknown[]) =>
          data instanceof Uint8Array && data.length === ARCHIVE.length - 32 &&
          ARCHIVE.subarray(0, -32).equals(data),
        ).length;
        try {
          const first = request();
          await waiting.promise;
          const others = await Promise.all([request(), request(), request()]);
          const owner = trials[0]!.usage();
          const requestBytes = Buffer.byteLength(JSON.stringify({ preparation: { identity: IDENTITY } }));
          // The server owns decoded text and the parsed body until send settles.
          assert.equal(owner.live - 3 * requestBytes, ARCHIVE.length);
          assert.equal(owner.live, ARCHIVE.length + 3 * requestBytes);
          assert.equal(owner.spent.builds, 1);
          assert.equal(owner.spent.retimes, 3);
          assert.equal(owner.incomplete, false);
          assert.equal(owner.spent.publications, 1);
          assert.equal(owner.spent.handouts, 1);
          assert.ok(owner.peak.live >= 2 * ARCHIVE.length);
          assert.equal(trials.length, 4);
          for (const peer of trials.slice(1)) {
            const { spent } = peer.usage();
            assert.deepEqual([spent.joins, spent.reads, spent.builds, spent.writes], [1, 0, 0, 1]);
          }
          finish!();
          finish = () => {};
          for (const result of [await first, ...others]) assert.deepEqual(result.body, ARCHIVE);
          assert.equal(children.length, 1);
          assert.equal(verified(), 1);
          assert.deepEqual((await request()).body, ARCHIVE);
          assert.equal(verified(), 2);
          assert.equal(children.length, 1);
          const cached = trials[4]!.usage();
          assert.equal(cached.spent.reads, 1);
          assert.equal(cached.spent.verifications, 1);
          assert.equal(cached.spent.builds, 0);
          assert.equal(cached.spent.publications, 0);
          assert.ok(cached.peak.live >= 2 * ARCHIVE.length);
        } finally {
          finish?.();
          await server.stop();
          await server.close();
        }
        for (const trial of trials) {
          const { live, reserved, peak } = trial.usage();
          assert.deepEqual([live, reserved], [0, 0]);
          assert.ok(peak.rss > 0);
        }
      });
    });

    /** Ask for the archives of these inputs one after another. */
    async function ask(server: IServer, inputs: readonly string[]): Promise<number[]> {
      const statuses: number[] = [];
      for (const hex of inputs) {
        const { status }: IReply = await server.request("POST", "/__automovie/archive/skin/resolved", {
          headers: writeHeaders(server.port),
          body: JSON.stringify({ preparation: { identity: `sha256:${hex.repeat(64)}` } }),
        });
        statuses.push(status);
      }
      return statuses;
    }

    test("list the kept stage results once while what they keep fits, and again when it may not", async (): Promise<void> => {
      await withRoot(async (root: string): Promise<void> => {
        linkEsbuild(root);
        let kept: number = 10;
        playChildren((): number => kept);
        const listed = vi.spyOn(fsPromises, "readdir");
        syncBuiltinESMExports();
        const listings = (): number =>
          listed.mock.calls.filter(([folder]): boolean => path.basename(String(folder)) === "archive-stages").length;
        const server: IServer = await startServer(root);
        try {
          assert.deepEqual(await ask(server, ["1", "2", "3"]), [200, 200, 200]);
          assert.equal(listings(), 1);
          // These bytes pass the limit of a gibibyte together with the others.
          kept = 2 ** 30;
          assert.deepEqual(await ask(server, ["4"]), [200]);
          assert.equal(listings(), 2);
        } finally {
          await server.stop();
          await server.close();
        }
      });
    });

    test("try to bundle a program that does not bundle once for each request", async (): Promise<void> => {
      await withRoot(async (root: string): Promise<void> => {
        const builds: () => number = linkEsbuild(root);
        fs.appendFileSync(path.join(root, "node_modules", "esbuild", "index.js"), [
          "",
          "const { build } = exports;",
          'exports.build = async (options) => { await build(options); throw new Error("refused"); };',
        ].join("\n"));
        const scripts: string[] = playChildren();
        const server: IServer = await startServer(root);
        try {
          assert.deepEqual(await ask(server, ["1"]), [500]);
          assert.deepEqual([builds(), scripts.length], [1, 0]);
        } finally {
          await server.stop();
          await server.close();
        }
      });
    });
  });

  test("an edit inside the program misses under an unchanged SDK and restoring it reuses the verified bundle", async (): Promise<void> => {
    await withRoot(async (root: string): Promise<void> => {
      const builds: () => number = linkEsbuild(root);
      fs.mkdirSync(path.join(root, "src"));
      fs.writeFileSync(path.join(root, "src", "shape.ts"), "export const SIZE = 1;\n");
      fs.writeFileSync(
        path.join(root, "src", "prepare.ts"),
        'import { SIZE } from "./shape";\nexport const prepareArchive = () => SIZE;\n',
      );
      let runs: number = 0;
      const clock = vi.spyOn(Date, "now").mockReturnValue(Date.now() + 60_000);
      const server: IServer = await startServer(root, {
        sdkIdentity: async (): Promise<string> => SDK,
        prepare: async (request: IPageArchiveRequest) => {
          runs++;
          fs.writeFileSync(request.output, ARCHIVE);
          return { success: true as const, identity: IDENTITY, bytes: ARCHIVE.length };
        },
      });
      const ask = async (): Promise<{ source: string; bytes: number }> =>
        JSON.parse((await server.request("POST", PREPARE, {
          headers: writeHeaders(server.port),
          body: prepareBody({}),
        })).body.toString()) as { source: string; bytes: number };
      try {
        assert.deepEqual(await ask(), { identity: IDENTITY, bytes: ARCHIVE.length, source: "prepared" });
        assert.deepEqual([runs, builds()], [1, 1]);
        for (const count of [8, 16]) {
          for (let i = 0; i < count; ++i) {
            fs.writeFileSync(path.join(root, "notes.ts"), String(i));
            assert.equal((await ask()).source, "hit");
          }
          assert.deepEqual([runs, builds()], [1, 1]);
        }
        fs.writeFileSync(path.join(root, "src", "shape.ts"), "export const SIZE = 2;\n");
        assert.equal((await ask()).source, "prepared");
        assert.deepEqual([runs, builds()], [2, 2]);
        fs.writeFileSync(path.join(root, "src", "shape.ts"), "export const SIZE = 1;\n");
        assert.equal((await ask()).source, "hit");
        assert.deepEqual([runs, builds()], [2, 2]);
      } finally {
        clock.mockRestore();
        await server.close();
      }
    });
  });

  test.each([5, 64])("a damaged stored archive is reported and rebuilt instead of reported as a hit (%i bytes)", async (size): Promise<void> => {
    await withRoot(async (root: string): Promise<void> => {
      fs.mkdirSync(path.join(root, "src"), { recursive: true });
      fs.writeFileSync(path.join(root, "src", "prepare.ts"), "export {};\n");
      writeStoreFile(root, Buffer.alloc(size, 3));
      let runs: number = 0;
      const reported: string[] = [];
      const server: IServer = await startServer(root, {
        stderr: (line: string): void => { reported.push(line); },
        prepare: async (request: IPageArchiveRequest) => {
          runs++;
          fs.writeFileSync(request.output, ARCHIVE);
          return { success: true as const, identity: IDENTITY, bytes: ARCHIVE.length };
        },
      });
      try {
        const reply: IReply = await server.request("POST", PREPARE, {
          headers: writeHeaders(server.port),
          body: prepareBody({}),
        });
        assert.equal(reply.status, 200);
        assert.deepEqual(JSON.parse(reply.body.toString()), {
          identity: IDENTITY,
          bytes: ARCHIVE.length,
          source: "prepared",
        });
        assert.equal(runs, 1);
        assert.ok(reported.some((line: string): boolean => /damaged/u.test(line)));
        const second: IReply = await server.request("POST", PREPARE, {
          headers: writeHeaders(server.port),
          body: prepareBody({}),
        });
        assert.equal(second.status, 200);
        assert.deepEqual(JSON.parse(second.body.toString()), {
          identity: IDENTITY,
          bytes: ARCHIVE.length,
          source: "hit",
        });
        assert.equal(runs, 1);
        assert.equal(reported.filter((line) => /damaged/u.test(line)).length, 1);
        assert.deepEqual(fs.readFileSync(storeFile(root)), ARCHIVE);
      } finally {
        await server.close();
      }
    });
  });

  test("an external same-size replacement invalidates retained archive bytes", async (): Promise<void> => {
    await withRoot(async (root: string): Promise<void> => {
      writeStoreFile(root, ARCHIVE);
      const server: IServer = await startServer(root, {
        archives: createPageArchiveMemory(),
      });
      try {
        assert.deepEqual((await server.request("GET", PATH)).body, ARCHIVE);
        const replacement: Buffer = createSkinArchiveFixture(IDENTITY, 11);
        assert.equal(replacement.length, ARCHIVE.length);
        const temp: string = storeFile(root) + ".replacement";
        fs.writeFileSync(temp, replacement);
        fs.renameSync(temp, storeFile(root));
        assert.deepEqual((await server.request("GET", PATH)).body, replacement);
      } finally {
        await server.close();
      }
    });
  });

  test("never sends a malformed stream or an archive with a different producer or identity", async () => {
    await withRoot(async (root) => {
      const server = await startServer(root);
      try {
        for (const bytes of [
          Buffer.alloc(200_001, 37),
          createSkinArchiveFixture(IDENTITY, 1, undefined, { producer: "cloth" }),
          createSkinArchiveFixture("sha256:" + "b".repeat(64)),
          ...[0, 10, ARCHIVE.length - 33, ARCHIVE.length - 1].map((index) => {
            const copy = Buffer.from(ARCHIVE);
            copy[index] = copy[index]! ^ 1;
            return copy;
          }),
        ]) {
          writeStoreFile(root, bytes);
          const reply = await server.request("GET", PATH);
          assert.equal(reply.status, 500);
          assert.equal(reply.body.length, 0);
        }
      } finally {
        await server.stop();
        await server.close();
      }
    });
  });

  test("a peer hold and release preserve an accepted revision until actual replacement", async () => {
    await withRoot(async (root) => {
      fs.mkdirSync(path.join(root, "src"));
      fs.writeFileSync(path.join(root, "src", "prepare.ts"), "export {};");
      writeStoreFile(root, ARCHIVE);
      const file = storeFile(root);
      const first = await startServer(root, {
        archives: createPageArchiveMemory(),
        prepare: async () => assert.fail("the intact SDK archive should answer"),
      });
      try {
        const accepted = await first.request("POST", PREPARE, {
          headers: writeHeaders(first.port), body: prepareBody({}),
        });
        assert.equal(accepted.status, 200);
        assert.equal(JSON.parse(accepted.body.toString()).source, "hit");
        const revision = accepted.headers["x-automovie-revision"];
        assert.equal(typeof revision, "string");
        const url = PATH + "?revision=" + revision;
        const before = fs.statSync(file, { bigint: true });
        async function unchanged(): Promise<void> {
          const after = fs.statSync(file, { bigint: true });
          assert.deepEqual([after.ino, after.mtimeNs, after.ctimeNs],
            [before.ino, before.mtimeNs, before.ctimeNs]);
          for (const target of [PATH, url]) {
            const reply = await first.request("GET", target);
            assert.equal(reply.status, 200);
            assert.deepEqual(reply.body, ARCHIVE);
          }
        }
        await unchanged();
        const peer = await startServer(root);
        try {
          assert.deepEqual((await peer.request("GET", PATH)).body, ARCHIVE);
          await unchanged();
        } finally {
          await peer.close();
        }
        await unchanged();
        const replacement = createSkinArchiveFixture(IDENTITY, 13);
        assert.equal(replacement.length, ARCHIVE.length);
        const writer = await startServer(root);
        try {
          assert.equal((await writer.request("PUT", PATH, {
            headers: writeHeaders(writer.port), body: replacement,
          })).status, 204);
          assert.equal((await first.request("GET", url)).status, 409);
          assert.equal((await first.request("GET", PATH)).status, 409);
          assert.deepEqual((await writer.request("GET", PATH)).body, replacement);
        } finally {
          await writer.close();
        }
      } finally {
        await first.close();
      }
    });
  });

  test("accepted header and sequence revisions survive reverse GET and independent SDK PUT", async () => {
    await withRoot(async (root) => {
      linkEsbuild(root);
      const a = createSkinArchiveFixture(IDENTITY, 11);
      const b = createSkinArchiveFixture(IDENTITY, 22);
      for (const name of ["a", "b"])
        fs.writeFileSync(path.join(root, name + ".ts"), "export const prepareArchive = () => '" + name + "';");
      let runs = 0;
      const server = await startServer(root, {
        prepare: async (request) => {
          ++runs;
          if (request.spec === "fail") return { success: false, type: "run", message: "failed B" };
          request.onStage?.("ready");
          const bytes = request.entry.endsWith("a.ts") ? a : b;
          fs.writeFileSync(request.output, bytes);
          return { success: true, identity: IDENTITY, bytes: bytes.length };
        },
      });
      const headers = writeHeaders(server.port);
      const get = (revision: string) => server.request("GET", PATH + "?revision=" + revision);
      try {
        const first = await server.request("POST", PREPARE, { headers, body: prepareBody({ entry: "a.ts" }) });
        assert.equal(first.status, 200);
        const one = first.headers["x-automovie-revision"];
        assert.ok(typeof one === "string");
        const failed = await server.request("POST", PREPARE, {
          headers, body: prepareBody({ entry: "b.ts", spec: "fail" }),
        });
        assert.equal(failed.status, 500);
        assert.deepEqual((await server.request("GET", PATH)).body, a);
        const second = await server.request("POST", PREPARE, {
          headers: { ...headers, accept: "application/json-seq" }, body: prepareBody({ entry: "b.ts" }),
        });
        assert.equal(second.status, 200);
        const rows = second.body.toString().split("\x1e").slice(1).map((line) => JSON.parse(line));
        assert.deepEqual(rows.map((row) => row.type), ["stage", "result"]);
        assert.equal(rows[0].stage, "ready");
        assert.equal(rows[1].invocation, rows[0].invocation);
        assert.equal(rows[1].success, true);
        const two = rows[1].revision;
        assert.ok(typeof two === "string" && two !== one);
        assert.equal((await server.request("GET", PATH)).status, 409);
        assert.equal((await get("00000000-0000-4000-8000-000000000000")).status, 404);
        assert.equal((await server.request("PUT", PATH, { headers, body: ARCHIVE })).status, 204);
        assert.deepEqual(fs.readFileSync(storeFile(root)), ARCHIVE);
        for (const [id, bytes] of [[two, b], [one, a], [two, b]] as const) {
          const reply = await get(id);
          assert.equal(reply.status, 200);
          assert.deepEqual(reply.body, bytes);
        }
        assert.equal(runs, 3);
      } finally {
        await server.stop();
        await server.close();
      }
    });
  });

  test("two entries for one input keep their own programs and archives", async (): Promise<void> => {
    await withRoot(async (root: string): Promise<void> => {
      linkEsbuild(root);
      fs.mkdirSync(path.join(root, "src"), { recursive: true });
      fs.writeFileSync(path.join(root, "src", "a.ts"), "export const prepareArchive = () => 1;\n");
      fs.writeFileSync(path.join(root, "src", "b.ts"), "export const prepareArchive = () => 2;\n");
      let runs: number = 0;
      const server: IServer = await startServer(root, {
        sdkIdentity: async (): Promise<string> => SDK,
        prepare: async (request: IPageArchiveRequest) => {
          runs++;
          fs.writeFileSync(request.output, ARCHIVE);
          return { success: true as const, identity: IDENTITY, bytes: ARCHIVE.length };
        },
      });
      const ask = async (entry: string): Promise<{ source: string }> =>
        JSON.parse((await server.request("POST", PREPARE, {
          headers: writeHeaders(server.port),
          body: prepareBody({ entry }),
        })).body.toString()) as { source: string };
      try {
        assert.equal((await ask("src/a.ts")).source, "prepared");
        assert.equal((await ask("src/b.ts")).source, "prepared");
        assert.equal((await ask("src/a.ts")).source, "hit");
        assert.equal(runs, 2);
      } finally {
        await server.close();
      }
    });
  });

  test("the resolved route bundles its program once while its sources stand, and again for a replacement", async (): Promise<void> => {
    await withRoot(async (root: string): Promise<void> => {
      vi.spyOn(Date, "now").mockReturnValue(Date.now() + 60_000);
      const readBuildCount: () => number = linkEsbuild(root);
      const scripts: string[] = playChildren();
      let currentSdk: string = "sdk-v1";
      const server: IServer = await startServer(root, {
        sdkIdentity: async (): Promise<string> => currentSdk,
      });
      const target: string = "/__automovie/archive/skin/resolved";
      const headers = writeHeaders(server.port);
      const makeBody = (hex: string, replace?: boolean): string =>
        JSON.stringify({
          preparation: {
            identity: `sha256:${hex.repeat(64)}`,
            parameters: {},
            skeleton: {},
            construction: {},
          },
          ...(replace ? { replace: true } : {}),
        });
      const ask = async (hex: string, replace?: boolean): Promise<void> => {
        const reply: IReply = await server.request("POST", target, { headers, body: makeBody(hex, replace) });
        assert.equal(reply.status, 200, reply.body.toString("utf8"));
        assert.deepEqual(reply.body, createSkinArchiveFixture(`sha256:${hex.repeat(64)}`));
      };
      try {
        await ask("1");
        await ask("2");
        assert.equal(readBuildCount(), 1);
        await ask("2", true);
        assert.equal(readBuildCount(), 2);
        // Another revision of the SDK that leaves the program's own sources takes the kept script.
        currentSdk = "sdk-v2";
        await ask("3");
        await ask("4");
        assert.equal(readBuildCount(), 2);
        assert.equal(scripts.length, 5);
      } finally {
        await server.stop();
        await server.close();
      }
    });
  });
});
