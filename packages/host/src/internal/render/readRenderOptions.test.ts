import type { IRenderCommandOptions } from "./IRenderCommandOptions";
import assert from "node:assert/strict";
import { describe, test } from "vitest";


import { AutoMovieRenderInspectionKeys } from "@automovie/render";
import { readRenderOptions } from "./readRenderOptions";

describe("readRenderOptions", () => {
  test("accepts any whole number of samples per side", () => {
    for (const value of ["1", "2", "4", "0", "1.5", "-1", "two"]) {
      function read(): IRenderCommandOptions {
        return readRenderOptions(
          new Map([
            ["module", "subjects.ts"],
            ["supersample", value],
          ]),
          AutoMovieRenderInspectionKeys,
        );
      }
      if (["1", "2", "4"].includes(value))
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
      readRenderOptions(
        new Map([["module", "scene.ts"]]),
        AutoMovieRenderInspectionKeys,
      ),
      expected,
    );
  });

  test("separates host options, with a paired checkpoint and transparent background", () => {
    const identity: string = "1".repeat(64);
    const input: [string, string][] = [
      ["module", "scene.ts"],
      ["subject", "starter"],
      ["passes", "depth"],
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
        ["passes", "depth"],
      ]),
    };
    assert.deepEqual(
      readRenderOptions(new Map(input), AutoMovieRenderInspectionKeys),
      expected,
    );
  });

  test("names a delivery in place of a background", () => {
    assert.equal(
      readRenderOptions(
        new Map([
          ["module", "scene.ts"],
          ["delivery", "web"],
        ]),
        AutoMovieRenderInspectionKeys,
      ).delivery,
      "web",
    );
  });

  test("keeps the pose preset for the renderer to admit, and the landmark file", () => {
    const options: IRenderCommandOptions = readRenderOptions(
      new Map([
        ["module", "scene.ts"],
        ["passes", "pose"],
        ["pose", "bone-segments"],
        ["landmarks", "feet.json"],
      ]),
      AutoMovieRenderInspectionKeys,
    );
    assert.equal(options.request.get("pose"), "bone-segments");
    assert.equal(options.landmarks, "feet.json");
  });

  test("leaves the identity of a checkpoint to the host when none is given", () => {
    assert.deepEqual(
      readRenderOptions(
        new Map([
          ["module", "scene.ts"],
          ["checkpoint-dir", "frames"],
        ]),
        AutoMovieRenderInspectionKeys,
      ).checkpoint,
      { directory: "frames" },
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
        [
          [module, ["delivery", "web"], ["background", "scene"]],
          /--delivery or --background, not both/u,
        ],
        [[module, ["track", "ball@1:0.5"]], /not <id>@<frame>:<u>:<v>/u],
        [[module, ["track", "ball@1:0.5:1.5"]], /u and v from 0 to 1/u],
        [[module, ["flow", "yes"]], /--flow is a switch/u],
        [
          [module, ["checkpoint-identity", "1".repeat(64)]],
          /--checkpoint-identity needs --checkpoint-dir/u,
        ],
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
      assert.throws(
        () => readRenderOptions(new Map(input), AutoMovieRenderInspectionKeys),
        reason,
      );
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
      AutoMovieRenderInspectionKeys,
    );
    assert.deepEqual(result.draft, {
      size: { width: 640, height: 360 },
      fps: 10,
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
        ["shade", "clay"],
      ],
    );
  });

  test("keeps an explicit draft shade and trail and leaves the raster and rate to the subject", (): void => {
    const options: IRenderCommandOptions = readRenderOptions(
      new Map([
        ["module", "scene.ts"],
        ["draft", ""],
        ["shade", "beauty"],
        ["trail", "actor"],
      ]),
      AutoMovieRenderInspectionKeys,
    );
    assert.deepEqual(options.draft, {
      size: null,
      fps: null,
      slowMotion: 1,
      overlay: false,
    });
    assert.deepEqual(
      options.request,
      new Map([
        ["shade", "beauty"],
        ["trail", "actor"],
      ]),
    );
  });

  test("refuses options for the wrong mode and unsupported draft rasters or speeds", (): void => {
    const module: readonly [string, string] = ["module", "scene.ts"];
    const draft: readonly [string, string] = ["draft", ""];
    const cases: readonly [ReadonlyArray<readonly [string, string]>, RegExp][] =
      [
        [[["draft", "yes"]], /--draft is a switch/u],
        [[["overlay", ""]], /^Render without --draft takes no --overlay$/u],
        [[["fps", "15"]], /^Render without --draft takes no --fps$/u],
        [[["size", "480x270"]], /^Render without --draft takes no --size$/u],
        [[["slow-motion", "0.2"]], /^Render without --draft takes no --slow-motion$/u],
        [[["at", "1"]], /^Render without --draft takes no --at$/u],
        [[["shade", "clay"]], /^Render without --draft takes no --shade$/u],
        [[draft, ["at", "1"]], /^Render --draft takes no --at$/u],
        [[draft, ["fps", "0"]], /needs a positive sample rate/u],
        [[draft, ["fps", "1e2"]], /needs a positive sample rate/u],
        [[draft, ["overlay", "false"]], /--overlay is a switch/u],
        [
          [draft, ["background", "scene"]],
          /^Render --draft takes no --background$/u,
        ],
        [[draft, ["passes", "depth"]], /^Render --draft takes no --passes$/u],
        [[draft, ["pick", "0.5:0.5"]], /^Render --draft takes no --pick$/u],
        [[draft, ["rate", "5"]], /^Render --draft takes no --rate$/u],
        [[draft, ["track", "a@0:0:0"]], /^Render --draft takes no --track$/u],
        [[draft, ["flow", ""]], /^Render --draft takes no --flow$/u],
        [
          [draft, ["landmarks", "feet.json"]],
          /^Render --draft takes no --landmarks$/u,
        ],
        [[draft, ["size", "479x270"]], /positive even pixel dimensions/u],
        [[draft, ["size", "480x271"]], /positive even pixel dimensions/u],
        [[draft, ["size", "480"]], /needs an even/u],
        [[draft, ["slow-motion", "0.0"]], /playback speed above 0/u],
        [[draft, ["slow-motion", "1.1"]], /playback speed above 0/u],
      ];
    for (const [input, message] of cases)
      assert.throws(
        () =>
          readRenderOptions(
            new Map([module, ...input]),
            AutoMovieRenderInspectionKeys,
          ),
        { message },
      );
  });
});
