import assert from "node:assert/strict";
import { test } from "vitest";

import type { ISdkManifest } from "../internal/surface/ISdkManifest";
import { sdkArchiveErrors } from "./sdkArchiveErrors";

test("expects each file the manifest promises, though neither the disk nor the archive has it", () => {
  const manifest: ISdkManifest = {
    name: "@automovie/unit",
    files: ["src", "lib", "guides/*.md"],
    publishConfig: {
      module: "lib/index.mjs",
      types: "lib/index.d.ts",
      exports: {
        ".": {
          types: "./lib/index.d.ts",
          import: "./lib/index.mjs",
          default: "./lib/index.mjs",
        },
        "./guides/*.md": "./guides/*.md",
      },
    },
  };
  const complete: string[] = [
    "src/index.ts",
    "lib/index.d.ts",
    "lib/index.mjs",
    "guides/one.md",
  ];
  assert.deepEqual(
    sdkArchiveErrors(manifest, complete.slice(0, 3), complete),
    [],
  );
  assert.deepEqual(
    sdkArchiveErrors(
      manifest,
      ["src/index.ts", "lib/index.d.ts"],
      ["src/index.ts", "lib/index.d.ts"],
    ),
    ["Missing packed file lib/index.mjs", "No packed file matches guides/*.md"],
  );
});

test("checks packed members independently of the barrel and the SDK symbol walk", () => {
  const manifest: ISdkManifest = {
    name: "@automovie/unit",
    files: ["src", "lib", "!src/**/private.*", "!lib/**/private.*"],
    publishConfig: {
      main: "lib/index.js",
      types: "lib/index.d.ts",
      exports: { ".": { types: "./lib/index.d.ts", default: "./lib/index.js" } },
    },
  };
  const published: string[] = [
    "src/index.ts", "lib/index.js", "lib/index.d.ts",
    "src/internal/shape.ts", "lib/internal/shape.d.ts", "lib/internal/shape.js",
  ];
  const excluded: string[] = ["src/internal/private.ts", "lib/internal/private.d.ts", "lib/internal/private.js"];
  const disk: string[] = [...published, ...excluded];
  assert.deepEqual(sdkArchiveErrors(manifest, disk, published), []);
  const incomplete: string[] = published.filter((file: string): boolean => !file.startsWith("lib/internal/"));
  assert.deepEqual(sdkArchiveErrors(manifest, incomplete, incomplete), [
    "Missing packed file lib/internal/shape.d.ts",
    "Missing packed file lib/internal/shape.js",
  ]);
  for (const missing of published)
    assert.deepEqual(sdkArchiveErrors(manifest, disk, published.filter((
      file: string,
    ): boolean => file !== missing)),
      [`Missing packed file ${missing}`]);
  for (const extra of [...excluded, "lib/unknown.js"])
    assert.deepEqual(sdkArchiveErrors(manifest, disk, [...published, extra]),
      [`Unexpected packed file ${extra}`]);
  assert.deepEqual(sdkArchiveErrors(manifest, disk, [...published, "lib/index.js"]),
    ["Duplicate packed file lib/index.js"]);
});

test("expects emitted declaration and module files for tsx, mts, and cts sources", () => {
  const manifest: ISdkManifest = {
    name: "@automovie/unit",
    files: ["src", "lib"],
    publishConfig: {
      main: "lib/index.js",
      types: "lib/index.d.ts",
      exports: { ".": { types: "./lib/index.d.ts", default: "./lib/index.js" } },
    },
  };
  const sources: string[] = [
    "src/index.ts",
    "src/view.tsx",
    "src/loader.mts",
    "src/bridge.cts",
    "src/ambient.d.mts",
  ];
  const outputs: string[] = [
    "lib/index.js",
    "lib/index.d.ts",
    "lib/view.js",
    "lib/view.d.ts",
    "lib/loader.mjs",
    "lib/loader.d.mts",
    "lib/bridge.cjs",
    "lib/bridge.d.cts",
  ];
  const all: string[] = [...sources, ...outputs];
  assert.deepEqual(sdkArchiveErrors(manifest, all, all), []);
  assert.deepEqual(sdkArchiveErrors(manifest, sources, sources), [
    "Missing packed file lib/bridge.cjs",
    "Missing packed file lib/bridge.d.cts",
    "Missing packed file lib/index.d.ts",
    "Missing packed file lib/index.js",
    "Missing packed file lib/loader.d.mts",
    "Missing packed file lib/loader.mjs",
    "Missing packed file lib/view.d.ts",
    "Missing packed file lib/view.js",
  ]);
});
