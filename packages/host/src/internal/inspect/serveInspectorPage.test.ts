import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as http from "node:http";
import * as net from "node:net";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "vitest";

import { AutoMovieHostInspect } from "../../inspect/AutoMovieHostInspect";
import type { IPageArchivePlugin } from "../page/IPageArchivePlugin";
import { formatPageFileBase } from "../page/formatPageFileBase";
import { resolvePageArchive } from "../page/resolvePageArchive";
import { readProductionSdkIdentity } from "../production/imports/readProductionSdkIdentity";
import { readProductionLayout } from "../production/layout/readProductionLayout";
import { createSkinArchiveFixture } from "../test/skin/createSkinArchiveFixture";
import { serveInspectorPage } from "./serveInspectorPage";

interface IServerConfig {
  root: string;
  optimizeDeps: { entries: string[] };
  plugins: readonly { readonly name?: string }[];
  server: { host: string; port: number; strictPort: boolean; open: boolean };
}

/**
 * A recording Vite whose server starts unless told to fail, when created or
 * when it listens.
 */
function recording(
  failure: Error | null = null,
  at: "create" | "listen" = "create",
) {
  const calls: string[] = [];
  const configs: IServerConfig[] = [];
  const vite = {
    loadConfigFromFile: async (): Promise<null> => null,
    createServer: async (config: IServerConfig) => {
      calls.push("create");
      configs.push(config);
      if (failure !== null && at === "create") throw failure;
      return {
        listen: async (): Promise<void> => {
          calls.push("listen");
          if (failure !== null && at === "listen") throw failure;
        },
        close: async (): Promise<void> => {
          calls.push("close");
        },
      };
    },
  };
  return { vite, calls, configs };
}

function withRoot(run: (root: string) => Promise<void>): Promise<void> {
  const root: string = fs.mkdtempSync(
    path.join(os.tmpdir(), "automovie-inspect-page-"),
  );
  fs.mkdirSync(path.join(root, "src"));
  fs.writeFileSync(
    path.join(root, "src", "film.ts"),
    "export const subjects = () => [];\n",
  );
  return run(root).finally(() => fs.rmSync(root, { recursive: true }));
}

describe("serveInspectorPage", () => {
  test("serves a written page that mounts the inspector with the props and capture command", async () => {
    await withRoot(async (root: string): Promise<void> => {
      const { vite, calls, configs } = recording();
      const page: AutoMovieHostInspect.IServedPage = await serveInspectorPage({
        root,
        module: path.join("src", "film.ts"),
        vite,
        port: 5174,
        props: { take: 2 },
        captureCommand: ["automovie", "capture", "--module=src/film.ts"],
        captureShell: "fish",
      });
      const [config] = configs;
      assert.ok(config !== undefined);
      assert.ok(config.plugins.some((plugin) => plugin.name === "automovie-footage"));
      assert.deepEqual(config.server, {
        host: "127.0.0.1",
        port: 5174,
        strictPort: true,
        open: false,
      });
      const entry: string = config.optimizeDeps.entries[0]!;
      assert.match(
        entry,
        /^inspect-\d+-[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\.html$/u,
      );
      assert.equal(page.url, `http://127.0.0.1:5174/${entry}`);
      const html: string = fs.readFileSync(
        path.join(config.root, entry),
        "utf8",
      );
      assert.match(html, /<title>AutoMovie inspector<\/title>/u);
      assert.match(html, /<div id="root"><\/div>/u);
      const script: string = fs.readFileSync(
        path.join(config.root, entry.replace(/\.html$/u, ".js")),
        "utf8",
      );
      assert.match(script, /AutoMovieViewerInspector\.mountPage\(/u);
      assert.match(script, /subjects: subjects\(\{"take":2\}\)/u);
      assert.match(
        script,
        /captureCommand: AutoMovieViewerInspector\.offerCommand\(\["automovie","capture","--module=src\/film\.ts"\], "fish"\)/u,
      );
      assert.ok(
        script.includes(
          `readSound: AutoMovieViewerInspector.createSoundReader(window.location.origin + ${JSON.stringify(formatPageFileBase(root))})`,
        ),
      );

      await page.close();
      assert.deepEqual(calls, ["create", "listen", "close"]);
      assert.equal(fs.existsSync(path.join(config.root, entry)), false);
    });
  });

  test("picks a free loopback port when none is given and passes null props through", async () => {
    await withRoot(async (root: string): Promise<void> => {
      const { vite, configs } = recording();
      const page: AutoMovieHostInspect.IServedPage = await serveInspectorPage({
        root,
        module: path.join("src", "film.ts"),
        vite,
        port: null,
        props: undefined,
        captureCommand: ["automovie", "capture"],
      });
      assert.equal(configs.length, 1);
      for (const config of configs) {
        const port: number = config.server.port;
        assert.ok(Number.isInteger(port) && port >= 1 && port <= 65_535);
        const entry: string = config.optimizeDeps.entries[0]!;
        assert.equal(page.url, `http://127.0.0.1:${port}/${entry}`);
        assert.match(
          fs.readFileSync(
            path.join(config.root, entry.replace(/\.html$/u, ".js")),
            "utf8",
          ),
          /subjects: subjects\(null\)/u,
        );
      }
      await page.close();
    });
  });

  test("removes the written page when the server does not start", async () => {
    await withRoot(async (root: string): Promise<void> => {
      const failure: Error = new Error("port in use");
      const { vite, configs } = recording(failure);
      await assert.rejects(
        serveInspectorPage({
          root,
          module: path.join("src", "film.ts"),
          vite,
          port: 5174,
          props: null,
        }),
        (error: unknown): boolean => error === failure,
      );
      assert.deepEqual(
        configs.map((config) =>
          fs.existsSync(
            path.join(config.root, config.optimizeDeps.entries[0]!),
          ),
        ),
        [false],
      );
    });
  });

  test("closes the created server and removes the page when its port is taken", async () => {
    await withRoot(async (root: string): Promise<void> => {
      // Vite creates the server, watching the root, before listen finds the port taken.
      const failure: Error = new Error("Port 5174 is already in use");
      const { vite, calls, configs } = recording(failure, "listen");
      await assert.rejects(
        serveInspectorPage({
          root,
          module: path.join("src", "film.ts"),
          vite,
          port: 5174,
          props: null,
        }),
        (error: unknown): boolean => error === failure,
      );
      assert.deepEqual(calls, ["create", "listen", "close"]);
      assert.deepEqual(
        configs.map((config) =>
          fs.existsSync(
            path.join(config.root, config.optimizeDeps.entries[0]!),
          ),
        ),
        [false],
      );
    });
  });

  test("keeps the inspector archive store disk-authoritative across truncation and deletion", async () => {
    await withRoot(async (root: string): Promise<void> => {
      const hash: string = "b".repeat(64);
      const archive = createSkinArchiveFixture("sha256:" + hash, 5);
      const storedPath: string = resolvePageArchive(
        readProductionLayout(root).cache("archive"), "skin", hash, await readProductionSdkIdentity(root, "process"),
      ).file;
      fs.mkdirSync(path.dirname(storedPath), { recursive: true });
      fs.writeFileSync(storedPath, Buffer.alloc(64, 5));
      const { vite, configs } = recording();
      const page: AutoMovieHostInspect.IServedPage = await AutoMovieHostInspect.servePage({
        root,
        module: path.join("src", "film.ts"),
        vite,
        port: 5175,
        props: null,
      });
      const skinPlugin: IPageArchivePlugin | undefined =
        configs[0]?.plugins.find(
          (plugin: { readonly name?: string }): boolean =>
            plugin.name === "automovie-archive",
        ) as IPageArchivePlugin | undefined;
      assert.ok(skinPlugin !== undefined);
      let handler:
        | ((req: http.IncomingMessage, res: http.ServerResponse) => void)
        | undefined;
      skinPlugin.configureServer({
        middlewares: {
          use: (
            route: string,
            fn: (req: http.IncomingMessage, res: http.ServerResponse) => void,
          ): void => {
            if (route === "/__automovie/archive") handler = fn;
          },
        },
      });
      assert.ok(handler !== undefined);
      const server: http.Server = http.createServer(
        (req: http.IncomingMessage, res: http.ServerResponse): void => {
          req.url = (req.url ?? "").replace(/^\/__automovie\/archive/u, "");
          handler!(req, res);
        },
      );
      await new Promise<boolean>((resolve: (ok: boolean) => void): void => {
        server.listen(0, "127.0.0.1", (): void => resolve(true));
      });
      const listenPort: number = (server.address() as net.AddressInfo).port;
      const getArchive = (): Promise<{
        status: number;
        headers: http.IncomingHttpHeaders;
        body: Buffer;
      }> =>
        new Promise<{
          status: number;
          headers: http.IncomingHttpHeaders;
          body: Buffer;
        }>(
          (
            resolve: (reply: {
              status: number;
              headers: http.IncomingHttpHeaders;
              body: Buffer;
            }) => void,
            reject: (error: unknown) => void,
          ): void => {
            const req: http.ClientRequest = http.request(
              {
                host: "127.0.0.1",
                port: listenPort,
                method: "GET",
                path: `/__automovie/archive/skin/${hash}`,
                headers: {
                  host: "127.0.0.1:5175",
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
                    headers: res.headers,
                    body: Buffer.concat(chunks),
                  }),
                );
              },
            );
            req.on("error", reject);
            req.end();
          },
        );
      try {
        assert.equal((await getArchive()).status, 500);
        fs.writeFileSync(storedPath, archive);
        const first = await getArchive();
        assert.equal(first.status, 200);
        assert.deepEqual(first.body, archive);
        // Out-of-band truncation outside the byte budget must immediately answer 204 size.
        fs.truncateSync(storedPath, 39);
        const oversized = await getArchive();
        assert.equal(oversized.status, 204);
        assert.equal(oversized.headers["x-automovie-archive-refusal"], "size");
        // Restoring a valid archive on disk is immediately observable.
        fs.writeFileSync(storedPath, Buffer.alloc(72, 9));
        assert.equal((await getArchive()).status, 500);
        const updated = createSkinArchiveFixture("sha256:" + hash, 9);
        assert.equal(updated.length, archive.length);
        fs.writeFileSync(storedPath, updated);
        const refreshed = await getArchive();
        assert.equal(refreshed.status, 200);
        assert.deepEqual(refreshed.body, updated);
        // Out-of-band deletion must immediately answer 204 without serving stale bytes.
        fs.rmSync(storedPath);
        const missing = await getArchive();
        assert.equal(missing.status, 204);
      } finally {
        await page.close();
        await new Promise<boolean>((resolve: (ok: boolean) => void): void => {
          server.close((): void => resolve(true));
        });
      }
    });
  });
});
