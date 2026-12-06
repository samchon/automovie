import type { IAutoMovieMotionContactFreedom } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "node:test";

import { humanContactFreedomAxis } from "./humanContactFreedomAxis";

const Z = { x: 0, y: 0, z: 1 };
const Y = { x: 0, y: 1, z: 0 };

test("reads each freedom's free axis and bounds, spinning fully where none bound it", () => {
  const cases: [IAutoMovieMotionContactFreedom | undefined, ReturnType<typeof humanContactFreedomAxis>][] = [
    [undefined, undefined],
    [{ type: "fixed" }, undefined],
    [{ type: "sphere", normal: Y }, { axis: Y, from: -180, to: 180 }],
    [{ type: "cylinder", axis: Z }, { axis: Z, from: -180, to: 180 }],
    [{ type: "hook", axis: Z, across: Y, diagonal: 15 }, { axis: Z, from: -180, to: 180 }],
    [{ type: "cone", axis: Z, from: 20, to: 60 }, { axis: Z, from: -180, to: 180 }],
    [{ type: "ring", axis: Z, inward: Y, radius: 0.25 }, { axis: Z, from: -180, to: 180 }],
    [
      { type: "ring", axis: Z, inward: Y, radius: 0.25, arc: { from: -12, to: 20 } },
      { axis: Z, from: -12, to: 20 },
    ],
    [{ type: "slab", normal: Y }, { axis: Y, from: -180, to: 180 }],
    // A bias starts the fit; no bias leaves the start to the fit.
    [
      { type: "slab", normal: Y, turn: { from: -30, to: 45 }, bias: 10 },
      { axis: Y, from: -30, to: 45, start: 10 },
    ],
    [
      { type: "slab", normal: Y, turn: { from: -30, to: 45 }, bias: 0 },
      { axis: Y, from: -30, to: 45, start: 0 },
    ],
  ];
  for (const [freedom, expected] of cases)
    assert.deepEqual(humanContactFreedomAxis(freedom), expected);
});

test("throws on a path the goal did not resolve into a cylinder", () => {
  assert.throws(
    (): unknown =>
      humanContactFreedomAxis({
        type: "path",
        along: { type: "world", transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
        length: 1,
      }),
    /unresolved path freedom/,
  );
});
