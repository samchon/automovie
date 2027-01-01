import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import nodeFs, * as fs from "node:fs";
import * as http from "node:http";
import { createRequire, syncBuiltinESMExports } from "node:module";
import * as net from "node:net";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test, vi } from "vitest";

import { AutoMovieHostCaptureSession } from "../../capture/AutoMovieHostCaptureSession";
import { AutoMovieHostInspect } from "../../inspect/AutoMovieHostInspect";
import { AutoMovieHostPage } from "../../page/AutoMovieHostPage";
import { readProductionSdkIdentity } from "../production/imports/readProductionSdkIdentity";
import { readProductionLayout } from "../production/layout/readProductionLayout";
import { withCaptureProduction } from "../test/capture/withCaptureProduction";
import { createSkinArchiveFixture } from "../test/skin/createSkinArchiveFixture";
import type { IPageArchivePlugin } from "./IPageArchivePlugin";
import { resolvePageArchive } from "./resolvePageArchive";
import { serveProductionDrawPage } from "./serveProductionDrawPage";

describe("serveProductionDrawPage", () => {
  interface IServerConfig {
    root: string;
    cacheDir: string;
    optimizeDeps: { entries: string[] };
    resolve: { dedupe: string[] };
    plugins: {
      name: string;
      configureServer?: (server: IMiddlewareHost) => void;
    }[];
    server: {
      host: string;
      port: number;
      strictPort: boolean;
      open: boolean;
      hmr: boolean;
      watch: null;
    };
  }

  interface IMiddlewareHost {
    middlewares: { use: (route: string, handler: unknown) => void };
  }

  /** A recording Vite whose server starts unless told to fail, and which transforms at once unless told how. */
  function recording(
    failure: Error | null = null,
    clientEnvironment = true,
    transform?: () => Promise<void>,
  ) {
    const calls: string[] = [];
    const configs: IServerConfig[] = [];
    const routes: string[] = [];
    const vite = {
      loadConfigFromFile: async (): Promise<null> => null,
      createServer: async (config: IServerConfig) => {
        calls.push("create");
        configs.push(config);
        for (const plugin of config.plugins)
          plugin.configureServer?.({
            middlewares: { use: (route: string): number => routes.push(route) },
          });
        return {
          listen: async (): Promise<void> => {
            calls.push("listen");
            if (failure !== null) throw failure;
          },
          close: async (): Promise<void> => {
            calls.push("close");
          },
          ...(clientEnvironment
            ? {
                environments: {
                  client: {
                    warmupRequest: async (url: string): Promise<void> => {
                      calls.push(`warm ${url}`);
                      await transform?.();
                    },
                    moduleGraph: {
                      getModuleByUrl: async (url: string) => ({
                        url,
                        importedModules: new Set(),
                      }),
                    },
                  },
                },
              }
            : {}),
        };
      },
    };
    return { vite, calls, configs, routes };
  }

  function withRoot(run: (root: string) => Promise<void>): Promise<void> {
    const root: string = fs.mkdtempSync(
      path.join(os.tmpdir(), "automovie-draw-page-"),
    );
    fs.mkdirSync(path.join(root, "node_modules"));
    fs.mkdirSync(path.join(root, "src"));
    fs.writeFileSync(
      path.join(root, "src", "index.ts"),
      "export const subjects = [];\n",
    );
    return run(root).finally(() => fs.rmSync(root, { recursive: true }));
  }

  test("serves only local footage bytes to a same-origin draw page", async () => {
    await withRoot(async (root) => {
      const { configs, vite } = recording();
      const page = await serveProductionDrawPage({ root, module: "src/index.ts", vite });
      const config = configs[0]!;
      const server = http.createServer();
      const plugin = config.plugins.find(({ name }) => name === "automovie-footage");
      try {
        plugin!.configureServer!({
          middlewares: {
            use(route, handler) {
              assert.equal(route, "/__automovie/footage");
              server.on("request", handler as http.RequestListener);
            },
          },
        });
        await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
        const port = (server.address() as net.AddressInfo).port;
        const read = (asset: string, site = "same-origin") =>
          new Promise<{ status: number; bytes: Buffer }>((resolve, reject) => {
            http.get({
              host: "127.0.0.1", port, path: "/?asset=" + encodeURIComponent(asset),
              headers: { host: "127.0.0.1:" + config.server.port, "sec-fetch-site": site },
            }, (response) => {
              const chunks: Buffer[] = [];
              response.on("data", (chunk: Buffer) => chunks.push(chunk));
              response.on("error", reject);
              response.on("end", () => resolve({
                status: response.statusCode!, bytes: Buffer.concat(chunks),
              }));
            }).on("error", reject);
          });
        const file = "src/a & b.ppm";
        const frame = Buffer.concat([Buffer.from("P6\n1 1\n255\n"), Buffer.of(0, 255, 25)]);
        for (const bytes of [frame, Buffer.concat([frame, frame])]) {
          fs.writeFileSync(path.join(root, file), bytes);
          assert.deepEqual(await read(file), { status: 200, bytes });
        }
        const outside = fs.mkdtempSync(path.join(os.tmpdir(), "automovie-external-"));
        const link = path.join(root, "redirect");
        try {
          fs.writeFileSync(path.join(outside, "frame.ppm"), frame);
          fs.symlinkSync(outside, link, "junction");
          assert.equal((await read("redirect/frame.ppm")).status, 403);
        } finally {
          if (fs.existsSync(link)) fs.unlinkSync(link);
          fs.rmSync(outside, { recursive: true });
        }
        assert.equal((await read("src/missing.ppm")).status, 404);
        assert.equal((await read(file, "cross-site")).status, 403);
        for (const refused of ["../escape.ppm", "src/index.ts", ".git/config", path.join(root, file)])
          assert.deepEqual(await read(refused), { status: 403, bytes: Buffer.alloc(0) });
      } finally {
        server.closeAllConnections();
        await new Promise<void>((resolve) => server.close(() => resolve()));
        await page.close();
      }
    });
  });

  test("serves this run's entry from the kind's folder without reloading once its graph is transformed, and removes the entry on close", async () => {
    await withRoot(async (root: string): Promise<void> => {
      const { vite, calls, configs, routes } = recording();
      const stages: string[] = [];
      const page: AutoMovieHostPage.IServeDrawPageHandle =
        await serveProductionDrawPage({
          root,
          module: path.join("src", "index.ts"),
          vite,
          begin: (stage) => {
            stages.push(`requested ${stage}`);
            return (): void => {
              stages.push(`acknowledged ${stage}`);
            };
          },
        });
      const [config] = configs;
      assert.ok(config !== undefined);
      const folder: string = path.join(
        root,
        "node_modules",
        ".cache",
        "automovie",
        "draw",
      );
      assert.equal(config.root, folder);
      assert.equal(config.cacheDir, path.join(folder, ".vite"));
      const [entry] = config.optimizeDeps.entries;
      assert.ok(entry !== undefined);
      assert.match(
        entry,
        /^draw-\d+-[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\.html$/u,
      );
      assert.match(
        fs.readFileSync(
          path.join(folder, entry.replace(/\.html$/u, ".js")),
          "utf8",
        ),
        /AutoMovieRenderDraw\.installAutoMovieDraw\(subjects\);/u,
      );
      assert.deepEqual(
        [
          config.server.host,
          config.server.strictPort,
          config.server.hmr,
          config.server.watch,
        ],
        ["127.0.0.1", true, false, null],
      );
      assert.deepEqual(routes, [
        "/__automovie/archive",
        "/__automovie/footage",
        "/__automovie/asset",
        "/__automovie/motion",
        "/__automovie/frame",
      ]);
      assert.ok(page.frameTransport !== undefined);
      assert.equal(page.url, `http://127.0.0.1:${config.server.port}/${entry}`);
      assert.deepEqual(stages, [
        "requested vite-serve",
        "acknowledged vite-serve",
      ]);

      await page.close();
      assert.deepEqual(calls, [
        "create",
        "listen",
        `warm /${entry.replace(/\.html$/u, ".js")}`,
        "close",
      ]);
      assert.equal(fs.existsSync(path.join(folder, entry)), false);
      assert.equal(fs.existsSync(folder), true);
    });
  });

  test("reads what the production has installed once for all parts of the server", async () => {
    await withRoot(async (root: string): Promise<void> => {
      const folder: string = path.join(root, "node_modules", "dragon-body");
      fs.mkdirSync(folder);
      fs.writeFileSync(path.join(root, "package.json"), '{"dependencies":{"dragon-body":"1"}}');
      fs.writeFileSync(
        path.join(folder, "package.json"),
        '{"name":"dragon-body","version":"1.0.0","peerDependencies":{"dragon-body":"1","absent":"1"}}',
      );
      const { vite, configs } = recording();
      const read = vi.spyOn(nodeFs, "readFileSync");
      syncBuiltinESMExports();
      try {
        const page: AutoMovieHostPage.IServeDrawPageHandle =
          await serveProductionDrawPage({ root, module: path.join("src", "index.ts"), vite });
        await page.close();
        const manifests: number = read.mock.calls.filter(
          ([file]): boolean => path.basename(path.dirname(String(file))) === "dragon-body",
        ).length;
        assert.equal(manifests, 1);
      } finally {
        read.mockRestore();
        syncBuiltinESMExports();
      }
      // The list still names what a package shares with its host, where it is installed.
      assert.deepEqual(configs[0]!.resolve, { dedupe: ["dragon-body"] });
    });
  });

  test("gives concurrent runs their own entries in one shared root", async () => {
    await withRoot(async (root: string): Promise<void> => {
      const { vite, configs } = recording();
      const first: AutoMovieHostPage.IServeDrawPageHandle =
        await serveProductionDrawPage({
          root,
          module: path.join("src", "index.ts"),
          vite,
        });
      await new Promise((resolve) => setTimeout(resolve, 2));
      const second: AutoMovieHostPage.IServeDrawPageHandle =
        await serveProductionDrawPage({
          root,
          module: path.join("src", "index.ts"),
          vite,
        });
      const [a, b] = configs;
      assert.ok(a !== undefined && b !== undefined);
      assert.equal(a.root, b.root);
      assert.equal(a.cacheDir, b.cacheDir);
      assert.notEqual(a.optimizeDeps.entries[0], b.optimizeDeps.entries[0]);
      await first.close();
      assert.equal(
        fs.existsSync(path.join(b.root, b.optimizeDeps.entries[0]!)),
        true,
      );
      await second.close();
    });
  });

  test("closes the server, removes the entry and leaves the stage unacknowledged when Vite fails to listen", async () => {
    await withRoot(async (root: string): Promise<void> => {
      const failure: Error = new Error("port in use");
      const { vite, calls, configs } = recording(failure);
      const stages: string[] = [];
      await assert.rejects(
        serveProductionDrawPage({
          root,
          module: path.join("src", "index.ts"),
          vite,
          begin: (stage) => {
            stages.push(`requested ${stage}`);
            return undefined;
          },
        }),
        (error: unknown): boolean => error === failure,
      );
      assert.deepEqual(calls, ["create", "listen", "close"]);
      assert.deepEqual(stages, ["requested vite-serve"]);
      const [config] = configs;
      assert.equal(
        fs.existsSync(
          path.join(config!.root, config!.optimizeDeps.entries[0]!),
        ),
        false,
      );
    });
  });

  test("an interruption while the page graph is transformed closes the server and removes the entry", async (): Promise<void> => {
    await withRoot(async (root: string): Promise<void> => {
      const controller: AbortController = new AbortController();
      const reason: Error = new Error("Interrupted by SIGTERM.");
      const { vite, calls, configs } = recording(null, true, async () => {
        controller.abort(reason);
        await new Promise((resolve) => setImmediate(resolve));
      });
      await assert.rejects(
        serveProductionDrawPage({
          root, module: path.join("src", "index.ts"), vite, signal: controller.signal,
        }),
        (error: unknown): boolean => error === reason,
      );
      assert.equal(calls.at(-1), "close");
      const [config] = configs;
      assert.equal(
        fs.existsSync(path.join(config!.root, config!.optimizeDeps.entries[0]!)),
        false,
      );
    });
  });

  test("a failed serving acknowledgement closes the listening server", async (): Promise<void> => {
    await withRoot(async (root: string): Promise<void> => {
      const { vite, calls } = recording();
      const failure: Error = new Error("stage observer rejected");
      await assert.rejects(
        serveProductionDrawPage({
          root, module: path.join("src", "index.ts"), vite,
          begin: () => (): never => { throw failure; },
        }),
        failure,
      );
      assert.equal(calls.at(-1), "close");
    });
  });

  test("explains the Vite peer requirement and closes a server without a client environment", async () => {
    await withRoot(async (root: string): Promise<void> => {
      const { vite, calls, configs } = recording(null, false);
      await assert.rejects(
        serveProductionDrawPage({ root, module: "src/index.ts", vite }),
        {
          message: `The Vite server in ${root} has no client environment. Install the Vite version required by automovie's peer dependencies.`,
        },
      );
      assert.deepEqual(calls, ["create", "close"]);
      const [config] = configs;
      assert.equal(
        fs.existsSync(
          path.join(config!.root, config!.optimizeDeps.entries[0]!),
        ),
        false,
      );
    });
  });

  test.each(["draw", "inspect", "capture"])("%s forwards the archive trial receiver through public serving", async (kind) => {
    const closed: string[] = [];
    await withCaptureProduction({ closed, newPage: async () => assert.fail("unexpected page") },
      async ({ root, module }) => {
        const vite = createRequire(path.join(root, "package.json"))("vite") as {
          createServer: (config: IServerConfig) => Promise<object>;
        };
        const configs: IServerConfig[] = [];
        const create = vite.createServer;
        vite.createServer = async (config) => {
          configs.push(config);
          return create(config);
        };
        const trials: ReturnType<typeof AutoMovieCompiler.createJobTrial>[] = [];
        const props = {
          root, module, vite, props: null, port: null, backend: "software" as const, env: {},
          beginArchiveTrial() {
            assert.equal(this, props);
            const trial = AutoMovieCompiler.createJobTrial();
            trials.push(trial);
            return trial;
          },
        };
        const handle = kind === "draw" ? await AutoMovieHostPage.serveDrawPage(props)
          : kind === "inspect" ? await AutoMovieHostInspect.servePage(props)
            : await AutoMovieHostCaptureSession.open(props);
        const server = http.createServer();
        try {
          const config = configs[0]!;
          const plugin = config.plugins.find((item) => item.name === "automovie-archive") as IPageArchivePlugin;
          plugin.configureServer({ middlewares: { use(route, callback) {
            assert.equal(route, "/__automovie/archive");
            server.on("request", callback);
          } } });
          await new Promise<void>((resolve) => { server.listen(0, "127.0.0.1", () => resolve()); });
          const port = (server.address() as net.AddressInfo).port;
          const host = "127.0.0.1:" + config.server.port;
          assert.equal(trials.length, 0);
          for (const body of ["{}", '{"identity":"東京"}']) {
            const size = Buffer.byteLength(body);
            const status = await new Promise<number | undefined>((resolve, reject) => {
              const request = http.request({
                host: "127.0.0.1", port, path: "/skin/resolved", method: "POST",
                headers: { host, origin: "http://" + host, "sec-fetch-site": "same-origin",
                  "content-length": size, connection: "close" },
              }, (response) => {
                response.once("end", () => resolve(response.statusCode));
                response.resume();
              });
              request.on("error", reject);
              request.end(body);
            });
            assert.equal(status, 400);
            const usage = trials.at(-1)!.usage();
            assert.deepEqual([usage.spent.traversed, usage.peak.live, usage.peakReserved], [size, 4 * size, size]);
            assert.deepEqual([usage.live, usage.reserved, usage.spent.builds], [0, 0, 0]);
          }
          assert.equal(trials.length, 2);
          assert.notEqual(trials[0], trials[1]);
        } finally {
          if (server.listening) await new Promise<void>((resolve) => server.close(() => resolve()));
          await handle.close();
        }
        assert.deepEqual(closed, kind === "capture" ? ["browser", "server"] : ["server"]);
      });
  });

  test("enables in-memory archive reuse only when reuseArchives is true and clears it on close", async () => {
    await withRoot(async (root: string): Promise<void> => {
      const hash: string = "c".repeat(64);
      const archive = createSkinArchiveFixture("sha256:" + hash, 17);
      const storedPath: string = resolvePageArchive(
        readProductionLayout(root).cache("archive"), "skin", hash, await readProductionSdkIdentity(root, "process"),
      ).file;
      const mountSkinGet = async (
        reuseArchives: boolean | undefined,
      ): Promise<{
        page: AutoMovieHostPage.IServeDrawPageHandle;
        getArchive: () => Promise<{ status: number; body: Buffer }>;
        closeHttp: () => Promise<void>;
      }> => {
        fs.mkdirSync(path.dirname(storedPath), { recursive: true });
        fs.writeFileSync(storedPath, archive);
        const { vite, configs } = recording();
        const page: AutoMovieHostPage.IServeDrawPageHandle =
          await serveProductionDrawPage({
            root,
            module: path.join("src", "index.ts"),
            vite,
            ...(reuseArchives === undefined ? {} : { reuseArchives }),
          });
        const config: IServerConfig = configs[0]!;
        const skinPlugin = config.plugins.find(
          (plugin): boolean => plugin.name === "automovie-archive",
        );
        assert.ok(skinPlugin?.configureServer !== undefined);
        let handler:
          | ((req: http.IncomingMessage, res: http.ServerResponse) => void)
          | undefined;
        skinPlugin.configureServer({
          middlewares: {
            use: (route: string, fn: unknown): void => {
              if (route === "/__automovie/archive") {
                handler = fn as (
                  req: http.IncomingMessage,
                  res: http.ServerResponse,
                ) => void;
              }
            },
          },
        });
        assert.ok(handler !== undefined);
        const server: http.Server = http.createServer(
          (req: http.IncomingMessage, res: http.ServerResponse): void => {
            req.url = (req.url ?? "").replace(
              /^\/__automovie\/archive/u,
              "",
            );
            handler!(req, res);
          },
        );
        await new Promise<boolean>((resolve: (ok: boolean) => void): void => {
          server.listen(0, "127.0.0.1", (): void => resolve(true));
        });
        const listenPort: number = (server.address() as net.AddressInfo).port;
        const getArchive = (): Promise<{ status: number; body: Buffer }> =>
          new Promise<{ status: number; body: Buffer }>(
            (
              resolve: (reply: { status: number; body: Buffer }) => void,
              reject: (error: unknown) => void,
            ): void => {
              const req: http.ClientRequest = http.request(
                {
                  host: "127.0.0.1",
                  port: listenPort,
                  method: "GET",
                  path: `/__automovie/archive/skin/${hash}`,
                  headers: {
                    host: `127.0.0.1:${config.server.port}`,
                    "sec-fetch-site": "same-origin",
                    connection: "close",
                  },
                },
                (res: http.IncomingMessage): void => {
                  const chunks: Buffer[] = [];
                  res.on("data", (chunk: Buffer): void => {
                    chunks.push(chunk);
                  });
                  res.on("end", (): void =>
                    resolve({
                      status: res.statusCode!,
                      body: Buffer.concat(chunks),
                    }),
                  );
                },
              );
              req.on("error", reject);
              req.end();
            },
          );
        const closeHttp = (): Promise<void> =>
          new Promise<boolean>((resolve: (ok: boolean) => void): void => {
            server.close((): void => resolve(true));
          }).then((): void => undefined);
        return { page, getArchive, closeHttp };
      };

      // Default (opt-in omitted): disk remains authoritative after deletion.
      const uncached = await mountSkinGet(undefined);
      try {
        fs.writeFileSync(storedPath, Buffer.alloc(64, 17));
        assert.equal((await uncached.getArchive()).status, 500);
        fs.writeFileSync(storedPath, archive);
        assert.equal((await uncached.getArchive()).status, 200);
        fs.rmSync(storedPath);
        assert.equal((await uncached.getArchive()).status, 204);
      } finally {
        await uncached.page.close();
        await uncached.closeHttp();
      }

      // Opt-in reuseArchives: true serves from memory and clears on close.
      const cached = await mountSkinGet(true);
      let closedPage: boolean = false;
      try {
        const initial = await cached.getArchive();
        assert.equal(initial.status, 200);
        assert.deepEqual(initial.body, archive);
        fs.rmSync(storedPath);
        const warm = await cached.getArchive();
        assert.equal(warm.status, 200);
        assert.deepEqual(warm.body, archive);
        await cached.page.close();
        closedPage = true;
        const afterClose = await cached.getArchive();
        assert.equal(afterClose.status, 204);
      } finally {
        if (!closedPage) await cached.page.close();
        await cached.closeHttp();
      }
    });
  });

  test("removes the linked draw program when the subject module is missing and preserves startup error as cause when close also fails", async () => {
    await withRoot(async (root: string): Promise<void> => {
      // Link a package outside node_modules via a directory junction so Windows needs no elevation.
      const linkedTarget: string = path.join(root, "linked-pkg");
      fs.mkdirSync(linkedTarget, { recursive: true });
      fs.writeFileSync(
        path.join(linkedTarget, "package.json"),
        JSON.stringify({ name: "linked-pkg", version: "1.0.0" }),
      );
      fs.symlinkSync(
        linkedTarget,
        path.join(root, "node_modules", "linked-pkg"),
        "junction",
      );
      const { vite } = recording();
      await assert.rejects(
        AutoMovieHostPage.serveDrawPage({
          root,
          module: path.join("src", "missing.ts"),
          vite,
        }),
      );
      const programsDir: string = path.join(
        root,
        "node_modules",
        ".cache",
        "automovie",
        "draw",
        "node_modules",
      );
      assert.deepEqual(
        fs.existsSync(programsDir) ? fs.readdirSync(programsDir) : [],
        [],
      );

      // When listen() and server.close() both fail, AggregateError keeps listenError as cause and removes page & linked files.
      const listenError: Error = new Error("listen failed");
      const closeError: Error = new Error("server close failed");
      const failingVite = {
        loadConfigFromFile: async (): Promise<null> => null,
        createServer: async () => ({
          listen: async (): Promise<void> => {
            throw listenError;
          },
          close: async (): Promise<void> => {
            throw closeError;
          },
          environments: {
            client: {
              warmupRequest: async (): Promise<void> => {},
              moduleGraph: { getModuleByUrl: async () => null },
            },
          },
        }),
      };
      let rejected: unknown;
      try {
        await AutoMovieHostPage.serveDrawPage({
          root,
          module: path.join("src", "index.ts"),
          vite: failingVite,
        });
      } catch (error) {
        rejected = error;
      }
      assert.ok(rejected instanceof AggregateError);
      assert.equal(rejected.cause, listenError);
      assert.deepEqual(rejected.errors, [listenError, closeError]);
      assert.deepEqual(
        fs.existsSync(programsDir) ? fs.readdirSync(programsDir) : [],
        [],
      );
    });
  });
});
