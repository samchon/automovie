import type { IRenderCommandOptions } from "./IRenderCommandOptions";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { RENDER_OPTIONS } from "./RENDER_OPTIONS";
import { readRenderOptions } from "./readRenderOptions";

describe("readRenderOptions", () => {
  test("accepts only one or two samples per side", () => {
    for (const value of ["1", "2", "0", "1.5", "3"]) {
      function read(): IRenderCommandOptions {
        return readRenderOptions(
          new Map([
            ["module", "subjects.ts"],
            ["supersample", value],
          ]),
        );
      }
      if (value === "1" || value === "2")
        assert.equal(read().supersample, Number(value));
      else assert.throws(read, /supersample/u);
    }
  });

  test("uses the GPU and the normal scene when given only a module", () => {
    const expected: IRenderCommandOptions = {
      module: "scene.ts",
      props: null,
      out: null,
      backend: "gpu",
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
      ["backend", "software"],
      ["timeout-ms", "600000"],
      ["supersample", "1"],
      ["background", "transparent"],
      ["track", "ball@12:0.5:0.25, left hand@0:1:0"],
      ["flow", ""],
      ["checkpoint-dir", "media/cache"],
      ["checkpoint-identity", identity],
    ];
    const expected: IRenderCommandOptions = {
      module: "scene.ts",
      props: "case.json",
      out: "media/out",
      backend: "software",
      timeout: 600_000,
      supersample: 1,
      background: "transparent",
      checkpoint: { directory: "media/cache", identity },
      tracks: [
        { id: "ball", frame: 12, u: 0.5, v: 0.25 },
        { id: "left hand", frame: 0, u: 1, v: 0 },
      ],
      flow: true,
      request: new Map([
        ["subject", "starter"],
        ["at", "1"],
      ]),
    };
    assert.deepEqual(readRenderOptions(new Map(input)), expected);
    // A switch takes no value and is no option of the request grammar.
    assert.deepEqual(
      [...RENDER_OPTIONS].sort(),
      input
        .filter(
          ([option]) =>
            option !== "subject" && option !== "at" && option !== "flow",
        )
        .map(([option]) => option)
        .sort(),
    );
  });

  test("identifies missing and invalid render options and checkpoint partners", () => {
    const module: readonly [string, string] = ["module", "scene.ts"];
    const cases: readonly [ReadonlyArray<readonly [string, string]>, RegExp][] =
      [
        [[["subject", "starter"]], /needs --module/u],
        [[module, ["out", " "]], /--out needs a value/u],
        [[module, ["backend", "vulkan"]], /vulkan/u],
        [[module, ["background", "green"]], /not scene or transparent/u],
        [[module, ["track", "ball@1:0.5"]], /not <id>@<frame>:<u>:<v>/u],
        [[module, ["track", "ball@1:0.5:1.5"]], /u and v from 0 to 1/u],
        [[module, ["flow", "yes"]], /--flow is a switch/u],
        [[module, ["checkpoint-dir", "frames"]], /together/u],
        [[module, ["checkpoint-identity", "1".repeat(64)]], /together/u],
        [
          [
            module,
            ["checkpoint-dir", "frames"],
            ["checkpoint-identity", "other"],
          ],
          /64 lowercase SHA-256 digits/u,
        ],
      ];
    for (const [input, reason] of cases)
      assert.throws(() => readRenderOptions(new Map(input)), reason);
  });

  test("separates draft playback speed from source sampling and inspection", (): void => {
    const result: IRenderCommandOptions = readRenderOptions(
      new Map([
        ["module", "scene.ts"],
        ["draft", ""],
        ["overlay", ""],
        ["from", "2"],
        ["to", "5"],
        ["size", "640x360"],
        ["fps", "10"],
        ["slow-motion", "0.2"],
        ["views", "side@focus=actor@follow"],
        ["grid", "-4,-4,4,4"],
      ]),
    );
    assert.deepEqual(result.draft, {
      width: 640,
      height: 360,
      slowMotion: 0.2,
      overlay: true,
    });
    assert.deepEqual(
      [...result.request],
      [
        ["from", "2"],
        ["to", "5"],
        ["views", "side@focus=actor@follow"],
        ["grid", "-4,-4,4,4"],
        ["rate", "10"],
        ["shade", "clay"],
      ],
    );
  });

  test("keeps an explicit draft shade and trail when using the default raster and clock", (): void => {
    const options: IRenderCommandOptions = readRenderOptions(
      new Map([
        ["module", "scene.ts"],
        ["draft", ""],
        ["shade", "beauty"],
        ["trail", "actor"],
      ]),
    );
    assert.deepEqual(options.draft, {
      width: 480,
      height: 270,
      slowMotion: 1,
      overlay: false,
    });
    assert.deepEqual(
      options.request,
      new Map([
        ["shade", "beauty"],
        ["trail", "actor"],
        ["rate", "15"],
      ]),
    );
  });

  test("refuses options for the wrong mode and unsupported draft rasters or speeds", (): void => {
    const module: readonly [string, string] = ["module", "scene.ts"];
    const draft: readonly [string, string] = ["draft", ""];
    const cases: readonly [ReadonlyArray<readonly [string, string]>, RegExp][] =
      [
        [[["draft", "yes"]], /--draft is a switch/u],
        [[["overlay", ""]], /--overlay needs --draft/u],
        [[["fps", "15"]], /--fps needs --draft/u],
        [[["size", "480x270"]], /--size needs --draft/u],
        [[["slow-motion", "0.2"]], /--slow-motion needs --draft/u],
        [[draft, ["overlay", "false"]], /--overlay is a switch/u],
        [
          [draft, ["background", "scene"]],
          /--draft does not take --background/u,
        ],
        [[draft, ["passes", "depth"]], /--draft does not take --passes/u],
        [[draft, ["pick", "0.5:0.5"]], /--draft does not take --pick/u],
        [[draft, ["rate", "5"]], /--draft does not take --rate/u],
        [[draft, ["track", "a@0:0:0"]], /--draft does not take --track/u],
        [[draft, ["flow", ""]], /--draft does not take --flow/u],
        [[draft, ["size", "479x270"]], /positive even pixel dimensions/u],
        [[draft, ["size", "480x271"]], /positive even pixel dimensions/u],
        [[draft, ["size", "480"]], /needs an even/u],
        [[draft, ["slow-motion", "0.0"]], /playback speed above 0/u],
        [[draft, ["slow-motion", "1.1"]], /playback speed above 0/u],
      ];
    for (const [input, message] of cases)
      assert.throws(() => readRenderOptions(new Map([module, ...input])), {
        message,
      });
  });
});
