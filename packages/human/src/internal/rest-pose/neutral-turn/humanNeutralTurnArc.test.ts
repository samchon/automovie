import type { AutoMovieQuaternionTuple, AutoMovieVector3Tuple } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanSkeletonMathRotate } from "../../kinematics/skeleton-math/humanSkeletonMathRotate";
import { humanNeutralTurnArc } from "./humanNeutralTurnArc";

const TOLERANCE: number = 1e-14;

describe("humanNeutralTurnArc", () => {
  test("is the shortest rotation, about from x to, that carries one direction onto the other", () => {
    const s: number = Math.SQRT1_2;
    // A quarter turn about +z takes x to y.
    near(humanNeutralTurnArc([2, 0, 0], [0, 5, 0]), [0, 0, s, s]);
    const from: AutoMovieVector3Tuple = [1, 2, -2];
    const to: AutoMovieVector3Tuple = [0, -3, 4];
    const q: AutoMovieQuaternionTuple = humanNeutralTurnArc(from, to);
    near(humanSkeletonMathRotate(q, [1 / 3, 2 / 3, -2 / 3]), [0, -0.6, 0.8]);
    assert.ok(Math.abs(Math.hypot(...q) - 1) <= TOLERANCE);
    // The axis is normal to both directions.
    assert.ok(Math.abs(q[0] * 1 + q[1] * 2 + q[2] * -2) <= TOLERANCE);
    assert.ok(Math.abs(q[1] * -3 + q[2] * 4) <= TOLERANCE);
  });

  test("is the identity between equal directions", () => {
    near(humanNeutralTurnArc([0, 0, 3], [0, 0, 1]), [0, 0, 0, 1]);
  });
});

function near(actual: readonly number[], expected: readonly number[]): void {
  actual.forEach((value: number, k: number): void =>
    assert.ok(Math.abs(value - (expected[k] ?? NaN)) <= TOLERANCE, `${actual} vs ${expected}`),
  );
}
