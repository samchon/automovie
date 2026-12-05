import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "node:test";

import type { AutoMovieCliPage } from "../../page/AutoMovieCliPage";
import { planPageBuildOptions } from "./planPageBuildOptions";
import { serveProductionDrawPage } from "./serveProductionDrawPage";

describe("serveProductionDrawPage", () => {
  interface IBuild {
    root: string;
    base: string;
    build: {
      outDir: string;
      emptyOutDir: boolean;
      target: string;
      commonjsOptions: object;
      rollupOptions: { input: string };
    };
  }

  interface IPreview {
    root: string;
    configFile: false;
    base: string;
    build: { outDir: string };
    preview: { host: string; port: number; strictPort: boolean; open: boolean };
  }

  /** A recording Vite whose build and preview succeed unless told to fail. */
  function recording(failure: Error | null = null) {
    const calls: string[] = [];
    const builds: IBuild[] = [];
    const previews: IPreview[] = [];
    const vite = {
      build: async (config: IBuild): Promise<void> => {
        calls.push("build");
        builds.push(config);
        assert.ok(fs.existsSync(config.build.rollupOptions.input));
        if (failure !== null) throw failure;
      },
      preview: async (config: IPreview) => {
        calls.push("preview");
        previews.push(config);
        return {
          resolvedUrls: null,
          httpServer: {
            close: (done: (error?: Error) => void): void => {
              calls.push("close");
              done();
            },
          },
        };
      },
    };
    return { vite, calls, builds, previews };
  }

  function withRoot(run: (root: string) => Promise<void>): Promise<void> {
    const root: string = fs.mkdtempSync(path.join(os.tmpdir(), "automovie-draw-page-"));
    fs.mkdirSync(path.join(root, "src"));
    fs.writeFileSync(path.join(root, "src", "index.ts"), "export const subjects = [];\n");
    return run(root).finally(() => fs.rmSync(root, { recursive: true }));
  }

  test("builds the written page once, previews that build and removes it on close", async () => {
    await withRoot(async (root: string): Promise<void> => {
      const { vite, calls, builds, previews } = recording();
      const stages: string[] = [];
      const page: AutoMovieCliPage.IServeDrawPageHandle = await serveProductionDrawPage({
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
      const [build] = builds;
      const [preview] = previews;
      assert.ok(build !== undefined && preview !== undefined);
      const { target, commonjsOptions } = planPageBuildOptions();
      assert.equal(build.base, "./");
      assert.equal(build.build.target, target);
      assert.deepEqual(build.build.commonjsOptions, commonjsOptions);
      assert.equal(build.build.emptyOutDir, true);
      assert.equal(build.build.outDir, path.join(build.root, "dist"));
      assert.equal(build.build.rollupOptions.input, path.join(build.root, "index.html"));
      assert.match(
        fs.readFileSync(path.join(build.root, "main.js"), "utf8"),
        /AutoMovieRenderDraw\.installAutoMovieDraw\(subjects\);/u,
      );
      assert.deepEqual(
        [preview.root, preview.configFile, preview.base, preview.build.outDir],
        [build.root, false, "./", build.build.outDir],
      );
      assert.equal(preview.preview.host, "127.0.0.1");
      assert.equal(preview.preview.strictPort, true);
      assert.equal(page.url, `http://127.0.0.1:${preview.preview.port}/index.html`);
      assert.deepEqual(stages, [
        "requested vite-build",
        "acknowledged vite-build",
        "requested vite-preview",
        "acknowledged vite-preview",
      ]);

      await page.close();
      assert.deepEqual(calls, ["build", "preview", "close"]);
      assert.equal(fs.existsSync(build.root), false);
    });
  });

  test("removes the written page and leaves the build unacknowledged when Vite fails", async () => {
    await withRoot(async (root: string): Promise<void> => {
      const failure: Error = new Error("Rollup failed to resolve import");
      const { vite, calls, builds } = recording(failure);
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
      assert.deepEqual(calls, ["build"]);
      assert.deepEqual(stages, ["requested vite-build"]);
      assert.equal(fs.existsSync(builds[0]!.root), false);
    });
  });
});
