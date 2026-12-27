import assert from "node:assert/strict";
import { test } from "vitest";

import type { ISdkManifest } from "../internal/surface/ISdkManifest";
import { packedEntryErrors } from "./packedEntryErrors.ts";

test("packing must keep declarations, executable paths and conditional precedence", (): void => {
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
