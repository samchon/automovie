import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanLimbFrameCarry } from "./humanLimbFrameCarry";

const TOLERANCE: number = 1e-14;

describe("humanLimbFrameCarry", () => {
  test("turns u by the rotation that takes one normal to the next", () => {
    // z to y is a quarter turn about -x, which takes y to -z.
    near(humanLimbFrameCarry([0, 1, 0], [0, 0, 1], [0, 1, 0]), [0, 0, -1]);
    // A vector on the rotation axis stays put.
    near(humanLimbFrameCarry([2, 0, 0], [0, 0, 3], [0, 5, 0]), [1, 0, 0]);
  });

  test("matches Rodrigues' formula for an oblique turn and stays normal to the new normal", () => {
    const angle: number = Math.PI / 6;
    const to: AutoMovieVector3Tuple = [Math.sin(angle), 0, Math.cos(angle)];
    // About +y by 30 degrees, x goes to (cos, 0, -sin).
    const carried: AutoMovieVector3Tuple = humanLimbFrameCarry([1, 0, 0], [0, 0, 1], to);
    near(carried, [Math.cos(angle), 0, -Math.sin(angle)]);
    assert.ok(Math.abs(carried[0] * to[0] + carried[1] * to[1] + carried[2] * to[2]) <= TOLERANCE);
  });

  test("only re-projects u when the normals are parallel", () => {
    near(humanLimbFrameCarry([3, 4, 5], [0, 0, 1], [0, 0, 2]), [0.6, 0.8, 0]);
  });
});

function near(actual: readonly number[], expected: readonly number[]): void {
  actual.forEach((value: number, k: number): void =>
    assert.ok(Math.abs(value - expected[k]!) <= TOLERANCE, `${actual} vs ${expected}`),
  );
}
