import type { IAutoMovieMotionHumanEffectorGoal } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readHumanHeadTargetTolerance } from "./readHumanHeadTargetTolerance";

describe("readHumanHeadTargetTolerance", () => {
  const goal = (tolerance?: IAutoMovieMotionHumanEffectorGoal["tolerance"]): IAutoMovieMotionHumanEffectorGoal => ({
    effector: { type: "head" },
    target: { type: "world", transform: { position: { x: 0, y: 1.6, z: 0.3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
    ...(tolerance === undefined ? {} : { tolerance }),
  });

  test("falls back to the contact point without a position tolerance", () => {
    assert.equal(readHumanHeadTargetTolerance(goal(), 0.004), 0.004);
    assert.equal(readHumanHeadTargetTolerance(goal({}), 0.004), 0.004);
  });

  test("reads a ball's radius", () => {
    assert.equal(readHumanHeadTargetTolerance(goal({ position: { type: "ball", radius: 0.02 } }), 0.004), 0.02);
  });

  test("reads a box's least half extent", () => {
    const box = { type: "box" as const, lower: { x: -0.1, y: -0.03, z: -0.5 }, upper: { x: 0.1, y: 0.01, z: 0.5 } };
    assert.equal(readHumanHeadTargetTolerance(goal({ position: box }), 0.004), 0.02);
  });
});
