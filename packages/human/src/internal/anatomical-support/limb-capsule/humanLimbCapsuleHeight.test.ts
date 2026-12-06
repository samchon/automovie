import type { AutoMovieVector3Tuple, IAutoMovieHumanBindingLimb } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanLimbCapsuleHeight } from "./humanLimbCapsuleHeight";

const TOLERANCE: number = 1e-12;

describe("humanLimbCapsuleHeight", () => {
  test("measures from the segment's nearest point to a cubic blend of the end radii", () => {
    const limb: IAutoMovieHumanBindingLimb = segment([0, 0, 0], [0, 100, 0], 10, 4);
    // Projected share f = 0.5: radius 10 + (4 - 10) / 8.
    near(humanLimbCapsuleHeight([30, 50, 40], limb), 50 - (10 - 6 / 8));
    // On the axis at its far end: the far radius below the surface.
    near(humanLimbCapsuleHeight([0, 100, 0], limb), -4);
  });

  test("clamps the projection to the segment's ends", () => {
    const limb: IAutoMovieHumanBindingLimb = segment([0, 0, 0], [0, 100, 0], 10, 4);
    near(humanLimbCapsuleHeight([0, -20, 0], limb), 20 - 10);
    near(humanLimbCapsuleHeight([3, 140, 4], limb), Math.hypot(3, 40, 4) - 4);
  });

  test("treats a zero-length segment as a sphere of the near radius", () => {
    near(humanLimbCapsuleHeight([3, 4, 0], segment([0, 0, 0], [0, 0, 0], 2, 9)), 3);
  });
});

function segment(
  from: AutoMovieVector3Tuple,
  to: AutoMovieVector3Tuple,
  near: number,
  far: number,
): IAutoMovieHumanBindingLimb {
  return {
    bone: "fixture",
    slot: 0,
    parent: null,
    from,
    to,
    near,
    far,
    turn: 0,
    planes: [],
    lips: null,
    midline: 0,
    clear: null,
    side: 1,
    rivals: [],
    own: [],
    contest: 0,
    kids: [],
  };
}

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <= TOLERANCE, `${actual} vs ${expected}`);
}
