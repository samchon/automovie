import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "vitest";

import type { ISdkManifest } from "../internal/surface/ISdkManifest";
import { findWorkspaceRoot } from "../internal/workspace/findWorkspaceRoot.ts";
import { packedEntryErrors } from "./packedEntryErrors.ts";

test("keeps the garment entry when subject entries go", (): void => {
  const manifest: ISdkManifest = JSON.parse(readFileSync(
    join(findWorkspaceRoot(process.cwd()), "packages/archetypes/package.json"), "utf8",
  ));
  const packed = {
    name: "@automovie/archetypes",
    main: "lib/index.js",
    module: "lib/index.mjs",
    types: "lib/index.d.ts",
    exports: {
      ".": { types: "./lib/index.d.ts", default: "./lib/index.mjs" },
      "./garment": { types: "./lib/models/garment/index.d.ts", default: "./lib/models/garment/index.mjs" },
      "./environments": { types: "./lib/environments/index.d.ts", default: "./lib/environments/index.mjs" },
      "./package.json": "./package.json",
      "./AGENTS.md": "./AGENTS.md",
      "./.agents/skills/*.md": "./.agents/skills/*.md",
    },
  };
  assert.deepEqual(packedEntryErrors(manifest, packed), []);
  const { "./garment": garment, ...remaining } = packed.exports;
  assert.deepEqual(packedEntryErrors(manifest, {
    ...packed,
    exports: { ...remaining, "./vehicles": garment },
  }), [
    "Packed export ./garment differs from publishConfig.exports",
    "Packed export ./vehicles differs from publishConfig.exports",
  ]);
});

test("packing must keep declarations, executable paths and conditional precedence", (): void => {
  const places: ISdkManifest = JSON.parse(readFileSync(
    join(findWorkspaceRoot(process.cwd()), "packages/environments/package.json"), "utf8",
  ));
  const packed = {
    name: "@automovie/environments",
    main: "lib/index.js",
    module: "lib/index.mjs",
    types: "lib/index.d.ts",
    exports: {
      ".": { types: "./lib/index.d.ts", default: "./lib/index.mjs" },
      "./package.json": "./package.json",
      "./AGENTS.md": "./AGENTS.md",
      "./.agents/skills/*.md": "./.agents/skills/*.md",
    },
  };
  assert.deepEqual(packedEntryErrors(places, packed), []);
  const { "./AGENTS.md": guide, ...exports } = packed.exports;
  assert.deepEqual(packedEntryErrors(places, { ...packed, exports }),
    [`Packed export ${guide} differs from publishConfig.exports`]);
  const manifest: ISdkManifest = {
    name: "sample",
    files: ["src", "lib"],
    publishConfig: {
      main: "lib/index.js",
      module: "lib/index.mjs",
      types: "lib/index.d.ts",
      bin: { sample: "lib/run.js" },
      exports: {
        ".": {
          types: "./lib/index.d.ts",
          import: "./lib/index.mjs",
          default: "./lib/index.js",
        },
        "./draw": { types: "./lib/draw.d.ts", default: "./lib/draw.js" },
        "./package.json": "./package.json",
      },
    },
  };
  assert.deepEqual(
    packedEntryErrors(manifest, {
      name: "sample",
      ...manifest.publishConfig,
      exports: {
        "./package.json": "./package.json",
        ...manifest.publishConfig.exports,
      },
    }),
    [],
  );
  assert.deepEqual(
    packedEntryErrors(manifest, {
      name: "other",
      main: "src/index.ts",
      types: "lib/other.d.ts",
      bin: { sample: "lib/other.js" },
      exports: {
        ".": {
          types: "./lib/index.d.ts",
          default: "./lib/index.js",
          import: "./lib/index.mjs",
        },
        "./draw": { types: "./lib/draw.d.ts", default: "./lib/draw.mjs" },
        "./private": "./lib/private.js",
      },
    }),
    [
      "Packed name other differs from sample",
      "Packed main differs from publishConfig.main",
      "Packed module differs from publishConfig.module",
      "Packed types differs from publishConfig.types",
      "Packed bin differs from publishConfig.bin",
      "Packed export . changes the order of its conditions",
      "Packed export ./draw differs from publishConfig.exports",
      "Packed export ./package.json differs from publishConfig.exports",
      "Packed export ./private differs from publishConfig.exports",
    ],
  );
});
