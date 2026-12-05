import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { AutoMovieCliRender } from "../../render/AutoMovieCliRender";
import type { AutoMovieCliRenderTypes } from "../../render/AutoMovieCliRenderTypes";
import { readRenderOptions } from "./readRenderOptions";

describe("readRenderOptions", () => {
  test("uses software rendering and the normal scene when given only a module", () => {
    const expected: AutoMovieCliRenderTypes.Options = {
      module: "scene.ts",
      props: null,
      out: null,
      backend: "software",
      timeout: 120_000,
      background: "scene",
      checkpoint: null,
      request: new Map(),
    };
    assert.deepEqual(
      readRenderOptions(new Map([["module", "scene.ts"]])),
      expected,
    );
  });

  test("separates host options, with a paired checkpoint and transparent background", () => {
    const identity: string = "1".repeat(64);
    const input: [string, string][] = [
      ["module", "scene.ts"],
      ["subject", "starter"],
      ["at", "1"],
      ["props", "case.json"],
      ["out", "media/out"],
      ["backend", "gpu"],
      ["timeout-ms", "600000"],
      ["background", "transparent"],
      ["checkpoint-dir", "media/cache"],
      ["checkpoint-identity", identity],
    ];
    const expected: AutoMovieCliRenderTypes.Options = {
      module: "scene.ts",
      props: "case.json",
      out: "media/out",
      backend: "gpu",
      timeout: 600_000,
      background: "transparent",
      checkpoint: { directory: "media/cache", identity },
      request: new Map([["subject", "starter"], ["at", "1"]]),
    };
    assert.deepEqual(readRenderOptions(new Map(input)), expected);
    assert.deepEqual(
      [...AutoMovieCliRender.OPTIONS].sort(),
      input.filter(([option]) => option !== "subject" && option !== "at")
        .map(([option]) => option)
        .sort(),
    );
  });

  test("identifies missing and invalid render options and checkpoint partners", () => {
    const module: readonly [string, string] = ["module", "scene.ts"];
    const cases: readonly [
      ReadonlyArray<readonly [string, string]>,
      RegExp,
    ][] = [
      [[["subject", "starter"]], /needs --module/u],
      [[module, ["out", " "]], /--out needs a value/u],
      [[module, ["backend", "vulkan"]], /vulkan/u],
      [[module, ["background", "green"]], /not scene or transparent/u],
      [[module, ["checkpoint-dir", "frames"]], /together/u],
      [[module, ["checkpoint-identity", "1".repeat(64)]], /together/u],
      [
        [module, ["checkpoint-dir", "frames"], ["checkpoint-identity", "other"]],
        /64 lowercase SHA-256 digits/u,
      ],
    ];
    for (const [input, reason] of cases)
      assert.throws(() => readRenderOptions(new Map(input)), reason);
  });
});
