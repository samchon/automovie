import assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "vitest";

import { AutoMovieHostBuild } from "./AutoMovieHostBuild";

describe("AutoMovieHostBuild.build", () => {
  test("stages build output in a sibling folder and swaps it atomically over the earlier output", async () => {
    const root: string = await fs.mkdtemp(
      path.join(os.tmpdir(), "automovie-host-build-"),
    );
    try {
      const seenOutDirs: string[] = [];
      const vite = {
        loadConfigFromFile: async () => null,
        build: async (config: { build: { outDir: string } }): Promise<void> => {
          seenOutDirs.push(config.build.outDir);
          await fs.mkdir(config.build.outDir, { recursive: true });
          await fs.writeFile(
            path.join(config.build.outDir, "index.html"),
            `built-${seenOutDirs.length}`,
          );
        },
      };

      await AutoMovieHostBuild.build({ root, vite });
      assert.equal(
        await fs.readFile(path.join(root, "dist", "index.html"), "utf8"),
        "built-1",
      );
      assert.ok(path.basename(path.dirname(seenOutDirs[0]!)).startsWith(".build-"));

      await AutoMovieHostBuild.build({ root, vite });
      assert.equal(
        await fs.readFile(path.join(root, "dist", "index.html"), "utf8"),
        "built-2",
      );
      const entries: string[] = await fs.readdir(root);
      assert.equal(
        entries.some((name) => name.startsWith(".build-") || name.endsWith(".build-publish")),
        false,
      );
    } finally {
      await fs.rm(root, { recursive: true, force: true });
    }
  });

  test("preserves the earlier published build when a subsequent Vite build fails", async () => {
    const root: string = await fs.mkdtemp(
      path.join(os.tmpdir(), "automovie-host-build-fail-"),
    );
    try {
      await fs.mkdir(path.join(root, "custom-out"), { recursive: true });
      await fs.writeFile(
        path.join(root, "custom-out", "index.html"),
        "earlier-good-build",
      );
      const buildError: Error = new Error("Rollup bundle failed");
      const vite = {
        loadConfigFromFile: async () => ({
          config: { build: { outDir: "custom-out" } },
        }),
        build: async (config: { build: { outDir: string } }): Promise<void> => {
          // Simulate Vite emptying outDir before failing.
          await fs.rm(config.build.outDir, { recursive: true, force: true });
          await fs.mkdir(config.build.outDir, { recursive: true });
          await fs.writeFile(
            path.join(config.build.outDir, "partial.js"),
            "broken",
          );
          throw buildError;
        },
      };

      await assert.rejects(
        AutoMovieHostBuild.build({ root, vite }),
        (error: unknown): boolean =>
          error instanceof Error &&
          error.message === `automovie build failed in ${root}` &&
          error.cause === buildError,
      );
      assert.equal(
        await fs.readFile(path.join(root, "custom-out", "index.html"), "utf8"),
        "earlier-good-build",
      );
      await assert.rejects(
        fs.access(path.join(root, "custom-out", "partial.js")),
      );
      const entries: string[] = await fs.readdir(root);
      assert.equal(
        entries.some((name) => name.startsWith(".build-") || name.endsWith(".build-publish")),
        false,
      );
    } finally {
      await fs.rm(root, { recursive: true, force: true });
    }
  });

  test("an interruption during the Vite build keeps the published build and leaves nothing else", async () => {
    const root: string = await fs.mkdtemp(
      path.join(os.tmpdir(), "automovie-host-build-interrupted-"),
    );
    try {
      await fs.mkdir(path.join(root, "dist"));
      await fs.writeFile(path.join(root, "dist", "index.html"), "published");
      const controller: AbortController = new AbortController();
      const reason: Error = new Error("Interrupted by SIGINT.");
      await assert.rejects(
        AutoMovieHostBuild.build({
          root,
          signal: controller.signal,
          vite: {
            loadConfigFromFile: async () => null,
            build: async (config: { build: { outDir: string } }): Promise<void> => {
              await fs.mkdir(config.build.outDir, { recursive: true });
              await fs.writeFile(path.join(config.build.outDir, "index.html"), "staged");
              controller.abort(reason);
            },
          },
        }),
        (error: unknown): boolean => error === reason,
      );
      assert.equal(
        await fs.readFile(path.join(root, "dist", "index.html"), "utf8"),
        "published",
      );
      assert.deepEqual(await fs.readdir(root), ["dist"]);
    } finally {
      await fs.rm(root, { recursive: true, force: true });
    }
  });

  test("refuses a linked build parent and a destination replaced during staging", async () => {
    const root: string = await fs.mkdtemp(
      path.join(os.tmpdir(), "automovie-host-build-guard-"),
    );
    const outside: string = path.join(root, "outside");
    const production: string = path.join(root, "production");
    const redirect: string = path.join(production, "redirect");
    try {
      await fs.mkdir(outside, { recursive: true });
      await fs.mkdir(production, { recursive: true });
      await fs.symlink(outside, redirect, "junction");
      try {
        await assert.rejects(
          AutoMovieHostBuild.build({
            root: production,
            vite: {
              loadConfigFromFile: async () => ({
                config: { build: { outDir: "redirect/dist" } },
              }),
              build: async (): Promise<void> => {
                assert.fail("Vite build must not run inside a linked parent");
              },
            },
          }),
          /linked or is not a directory/u,
        );
        assert.deepEqual(await fs.readdir(outside), []);
      } finally {
        await fs.unlink(redirect);
      }

      // A destination created concurrently during vite.build is refused and left intact.
      await assert.rejects(
        AutoMovieHostBuild.build({
          root: production,
          vite: {
            loadConfigFromFile: async () => null,
            build: async (config: { build: { outDir: string } }): Promise<void> => {
              await fs.mkdir(config.build.outDir, { recursive: true });
              await fs.writeFile(
                path.join(config.build.outDir, "index.html"),
                "staged-build",
              );
              await fs.mkdir(path.join(production, "dist"), { recursive: true });
              await fs.writeFile(
                path.join(production, "dist", "index.html"),
                "external-build",
              );
            },
          },
        }),
        /changed since staging/u,
      );
      assert.equal(
        await fs.readFile(path.join(production, "dist", "index.html"), "utf8"),
        "external-build",
      );
      const entries: string[] = await fs.readdir(production);
      assert.equal(
        entries.some(
          (name) => name.startsWith(".build-") || name.endsWith(".build-publish"),
        ),
        false,
      );
    } finally {
      await fs.rm(root, { recursive: true, force: true });
    }
  });
});
