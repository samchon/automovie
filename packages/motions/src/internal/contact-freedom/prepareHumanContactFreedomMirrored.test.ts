import type { IAutoMovieMotionContactFreedom, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "node:test";

import { prepareHumanContactFreedomMirrored } from "./prepareHumanContactFreedomMirrored";

/** A mirror across the hand's YZ plane. */
function flip(v: IAutoMovieVector3): IAutoMovieVector3 {
  return { x: -v.x, y: v.y, z: v.z };
}

const mirror = prepareHumanContactFreedomMirrored(flip);

test("reflects every direction and turns a bounded turn the other way", () => {
  const cases: [IAutoMovieMotionContactFreedom, IAutoMovieMotionContactFreedom][] = [
    [
      { type: "slab", normal: { x: 1, y: 1, z: 0 }, turn: { from: -30, to: 45 }, bias: 10 },
      { type: "slab", normal: { x: -1, y: 1, z: 0 }, turn: { from: -45, to: 30 }, bias: -10 },
    ],
    [
      { type: "ring", axis: { x: 0, y: 0, z: 1 }, inward: { x: 1, y: 0, z: 0 }, radius: 0.19, arc: { from: -12, to: 20 } },
      // The reflection negates a zero component to -0.
      { type: "ring", axis: { x: -0, y: 0, z: 1 }, inward: { x: -1, y: 0, z: 0 }, radius: 0.19, arc: { from: -20, to: 12 } },
    ],
    // A cone's slope bounds are no turn, so they stay.
    [
      { type: "cone", axis: { x: 1, y: 0, z: 0 }, from: 20, to: 60 },
      { type: "cone", axis: { x: -1, y: 0, z: 0 }, from: 20, to: 60 },
    ],
    [
      { type: "hook", axis: { x: 1, y: 0, z: 0 }, across: { x: 0.5, y: 1, z: 0 }, diagonal: 15 },
      { type: "hook", axis: { x: -1, y: 0, z: 0 }, across: { x: -0.5, y: 1, z: 0 }, diagonal: 15 },
    ],
    [
      { type: "cylinder", axis: { x: 1, y: 0, z: 0 } },
      { type: "cylinder", axis: { x: -1, y: 0, z: 0 } },
    ],
    [{ type: "fixed" }, { type: "fixed" }],
  ];
  for (const [freedom, expected] of cases) assert.deepEqual(mirror(freedom), expected);
});

test("mirrors back to the original", () => {
  const freedom: IAutoMovieMotionContactFreedom = {
    type: "slab",
    normal: { x: 1, y: 0, z: 0 },
    turn: { from: -30, to: 45 },
    bias: 10,
  };
  assert.deepEqual(mirror(mirror(freedom)), freedom);
});
