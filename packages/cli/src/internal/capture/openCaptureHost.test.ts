import assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "node:test";

import type { AutoMovieCliCaptureHost } from "../../capture/AutoMovieCliCaptureHost";
import type { IOpenedCaptureHost } from "./IOpenedCaptureHost";
import { openCaptureHost } from "./openCaptureHost";

/*
 * The production installs stub Render, Vite and Playwright packages. Each
 * stub appends what it is asked to `globalThis.automovieOpenLog`, and the
 * Chromium stub fails its launch when the environment's CHROME_PATH says so.
 */
const RENDER: string = "module.exports = { stub: 'render' };\n";
const VITE: string = `
const log = () => (globalThis.automovieOpenLog ??= []);
module.exports = {
  build: async () => { log().push("build"); },
  preview: async (config) => {
    log().push("preview " + config.preview.host);
    return { resolvedUrls: null, httpServer: { close: (done) => { log().push("close"); done(); } } };
  },
};
`;
const PLAYWRIGHT: string = `
const log = () => (globalThis.automovieOpenLog ??= []);
module.exports = {
  chromium: {
    launch: async (options) => {
      log().push("launch " + options.args.join(" ") + (options.executablePath === undefined ? "" : " at " + options.executablePath));
      if (options.executablePath === "missing") throw new Error("Executable doesn't exist at missing");
      return { version: () => "131.0", close: async () => {}, newPage: async () => ({}) };
    },
  },
};
`;

declare global {
  // eslint-disable-next-line no-var
  var automovieOpenLog: string[] | undefined;
}

describe("openCaptureHost", () => {
  test("serves the draw page, then launches Chromium for the backend, and reports both stages", async () => {
    await withProduction(async (root: string): Promise<void> => {
      const stages: string[] = [];
      const host: IOpenedCaptureHost = await openCaptureHost({
        root,
        module: "src/film.ts",
        backend: "software",
        env: {},
        timeout: 5000,
        observe: (activity: AutoMovieCliCaptureHost.Activity): void => {
          stages.push(`${activity.type} ${"stage" in activity ? activity.stage : ""}`);
        },
      });
      assert.deepEqual(host.render, { stub: "render" });
      assert.equal(host.backend, "swiftshader; Chromium 131.0");
      assert.equal(host.root, root);
      assert.equal(host.timeout, 5000);
      assert.match(host.page.url, /^http:\/\/127\.0\.0\.1:\d+\/index\.html$/u);
      assert.deepEqual(globalThis.automovieOpenLog, [
        "build",
        "preview 127.0.0.1",
        "launch --use-gl=angle --use-angle=swiftshader",
      ]);
      assert.deepEqual(stages, [
        "requested vite-build",
        "acknowledged vite-build",
        "requested vite-preview",
        "acknowledged vite-preview",
        "requested chromium-launch",
        "acknowledged chromium-launch",
      ]);
      await host.page.close();
    });
  });

  test("closes the served page when Chromium does not start", async () => {
    await withProduction(async (root: string): Promise<void> => {
      await assert.rejects(
        openCaptureHost({ root, module: "src/film.ts", backend: "gpu", env: { CHROME_PATH: "missing" } }),
        /No Chromium is installed for capture/u,
      );
      assert.deepEqual(globalThis.automovieOpenLog, [
        "build",
        "preview 127.0.0.1",
        "launch --use-gl=angle --use-angle=default --ignore-gpu-blocklist at missing",
        "close",
      ]);
    });
  });

  test("keeps the two-minute default budget when no timeout is given", async () => {
    await withProduction(async (root: string): Promise<void> => {
      const host: IOpenedCaptureHost = await openCaptureHost({ root, module: "src/film.ts", backend: "gpu", env: {} });
      assert.equal(host.timeout, 2 * 60 * 1000);
      assert.equal(host.backend, "gpu; Chromium 131.0");
      await host.page.close();
    });
  });
});

async function withProduction(run: (root: string) => Promise<void>): Promise<void> {
  const root: string = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), "automovie-host-")));
  globalThis.automovieOpenLog = undefined;
  try {
    await fs.writeFile(path.join(root, "package.json"), '{"name":"film"}');
    await fs.mkdir(path.join(root, "src"));
    await fs.writeFile(path.join(root, "src", "film.ts"), "export const subjects = [];\n");
    for (const [name, text] of [
      ["@automovie/render", RENDER],
      ["vite", VITE],
      ["playwright-core", PLAYWRIGHT],
    ] as const) {
      const folder: string = path.join(root, "node_modules", ...name.split("/"));
      await fs.mkdir(folder, { recursive: true });
      await fs.writeFile(path.join(folder, "package.json"), JSON.stringify({ name, main: "index.js" }));
      await fs.writeFile(path.join(folder, "index.js"), text);
    }
    await run(root);
  } finally {
    globalThis.automovieOpenLog = undefined;
    await fs.rm(root, { recursive: true, force: true });
  }
}
