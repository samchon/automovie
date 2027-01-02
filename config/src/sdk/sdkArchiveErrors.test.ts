import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, matchesGlob } from "node:path";
import { test } from "vitest";

import type { ISdkManifest } from "../internal/surface/ISdkManifest";
import { findWorkspaceRoot } from "../internal/workspace/findWorkspaceRoot.ts";
import { sdkArchiveErrors } from "./sdkArchiveErrors.ts";

test("checks repeated wildcard promises once and reports every missing occurrence", () => {
  for (const size of [8, 16]) {
    const target = "guides/*.md";
    const manifest: ISdkManifest = {
      name: "demo",
      files: ["src", "lib"],
      publishConfig: {
        exports: Object.fromEntries(Array.from({ length: size }, (_, i) => [String(i), target])),
      },
    };
    let reads = 0;
    const files = new Proxy(["src/index.ts", "lib/index.d.ts"], {
      get(array, key, receiver) {
        if (key === "0" || key === "1") ++reads;
        return Reflect.get(array, key, receiver);
      },
    });
    assert.deepEqual(sdkArchiveErrors(manifest, ["src/index.ts"], files),
      new Array<string>(size).fill(`No packed file matches ${target}`));
    assert.equal(reads, 2 * files.length);
    files.push("guides/.draft/one.md");
    assert.deepEqual(sdkArchiveErrors(manifest, ["src/index.ts"], files), []);
  }
});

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
    sdkArchiveErrors(manifest, complete, complete.slice(0, 3)),
    ["Missing packed file guides/one.md", "No packed file matches guides/*.md"],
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
  const places: ISdkManifest = JSON.parse(readFileSync(
    join(findWorkspaceRoot(process.cwd()), "packages/environments/package.json"), "utf8",
  ));
  const guide = ".agents/skills/contracts/SKILL.md";
  const suite = "src/primitives/AutoMovieEnvironmentOpening.test.ts";
  const entries = ["src/index.ts", "lib/index.js", "lib/index.mjs", "lib/index.d.ts",
    "package.json", "AGENTS.md", guide];
  const tree = [...entries, suite];
  assert.deepEqual(sdkArchiveErrors(places, tree, entries), []);
  assert.deepEqual(sdkArchiveErrors(places, tree, tree), [`Unexpected packed file ${suite}`]);
  for (const missing of ["AGENTS.md", guide]) {
    assert.ok(places.files.some((pattern) => matchesGlob(missing, pattern)), missing);
    assert.deepEqual(sdkArchiveErrors(places, tree, entries.filter((file) => file !== missing)),
      [`Missing packed file ${missing}`]);
  }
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

test("requires per-file CommonJS output for .cjs-only manifests and distinguishes bundled vs per-file .mjs", () => {
  const cjsOnly: ISdkManifest = {
    name: "@automovie/cjs-unit",
    files: ["src", "lib"],
    publishConfig: {
      main: "lib/index.cjs",
      types: "lib/index.d.cts",
      exports: { ".": { types: "./lib/index.d.cts", require: "./lib/index.cjs" } },
    },
  };
  const cjsDisk: string[] = [
    "src/index.ts",
    "src/helper.cts",
    "lib/index.cjs",
    "lib/index.js",
    "lib/index.d.ts",
    "lib/index.d.cts",
    "lib/helper.d.cts",
  ];
  // Omitting lib/helper.cjs from both disk and archive must still be reported.
  assert.deepEqual(sdkArchiveErrors(cjsOnly, cjsDisk, cjsDisk), [
    "Missing packed file lib/helper.cjs",
  ]);
  const cjsComplete: string[] = [...cjsDisk, "lib/helper.cjs"];
  assert.deepEqual(sdkArchiveErrors(cjsOnly, cjsComplete, cjsComplete), []);

  // Bundled .mjs-only manifest expects only declarations per helper source, not per-file .js/.mjs.
  const bundledMjs: ISdkManifest = {
    name: "@automovie/mjs-bundled",
    files: ["src", "lib"],
    publishConfig: {
      module: "lib/index.mjs",
      types: "lib/index.d.ts",
      exports: { ".": { types: "./lib/index.d.ts", import: "./lib/index.mjs" } },
    },
  };
  const bundledFiles: string[] = [
    "src/index.ts",
    "src/helper.ts",
    "lib/index.mjs",
    "lib/index.d.ts",
    "lib/helper.d.ts",
  ];
  assert.deepEqual(sdkArchiveErrors(bundledMjs, bundledFiles, bundledFiles), []);

  // Per-file .mjs-only package (extra lib/*.mjs on disk beyond promised entry) flags missing sibling .mjs.
  const perFileDisk: string[] = [
    "src/index.ts",
    "src/a.mts",
    "src/b.mts",
    "lib/index.mjs",
    "lib/index.d.ts",
    "lib/index.js",
    "lib/a.mjs",
    "lib/a.d.mts",
    "lib/b.d.mts",
  ];
  assert.deepEqual(sdkArchiveErrors(bundledMjs, perFileDisk, perFileDisk), [
    "Missing packed file lib/b.mjs",
  ]);
});
