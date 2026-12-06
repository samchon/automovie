import type { AutoMovieQuaternionTuple, AutoMovieVector3Tuple } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanSkeletonMathRotate } from "../../kinematics/skeleton-math/humanSkeletonMathRotate";
import { humanNeutralTurnFrame } from "./humanNeutralTurnFrame";

const TOLERANCE: number = 1e-12;

describe("humanNeutralTurnFrame", () => {
  test("carries the axis onto its target and turns the side direction onto the target side", () => {
    // Down to forward, with the lateral side kept lateral then turned to point up.
    const q: AutoMovieQuaternionTuple = humanNeutralTurnFrame([0, -1, 0], [0, 0, 1], [1, 0, 0], [0, 1, 0]);
    near(humanSkeletonMathRotate(q, [0, -1, 0]), [1, 0, 0]);
    near(humanSkeletonMathRotate(q, [0, 0, 1]), [0, 1, 0]);
    assert.ok(Math.abs(Math.hypot(...q) - 1) <= TOLERANCE);
  });

  test("only twists about the axis when the axis already points at its target", () => {
    const q: AutoMovieQuaternionTuple = humanNeutralTurnFrame([0, 0, 1], [1, 0, 0], [0, 0, 1], [0, 1, 0]);
    near(humanSkeletonMathRotate(q, [0, 0, 1]), [0, 0, 1]);
    near(humanSkeletonMathRotate(q, [1, 0, 0]), [0, 1, 0]);
  });

  test("uses only the target side's part normal to the target axis", () => {
    const target: AutoMovieVector3Tuple = [0, 1, 0];
    const q: AutoMovieQuaternionTuple = humanNeutralTurnFrame([1, 0, 0], [0, 1, 0], target, [3, 5, 4]);
    near(humanSkeletonMathRotate(q, [0, 1, 0]), [0.6, 0, 0.8]);
  });
});

function near(actual: readonly number[], expected: readonly number[]): void {
  actual.forEach((value: number, k: number): void =>
    assert.ok(Math.abs(value - (expected[k] ?? NaN)) <= TOLERANCE, `${actual} vs ${expected}`),
  );
}
