import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanLimbFrameOrthogonal } from "./humanLimbFrameOrthogonal";

const TOLERANCE: number = 1e-15;

describe("humanLimbFrameOrthogonal", () => {
  test("removes the component along a unit normal and normalizes the rest", () => {
    // [3, -4, 12] minus 12 z leaves [3, -4, 0], of length 5.
    near(humanLimbFrameOrthogonal([3, -4, 12], [0, 0, 1]), [0.6, -0.8, 0]);
  });

  test("leaves a vector already in the normal plane at unit length", () => {
    const s: number = Math.SQRT1_2;
    near(humanLimbFrameOrthogonal([2, 0, 0], [0, s, s]), [1, 0, 0]);
  });

  test("returns zero for a vector along the normal", () => {
    assert.deepEqual(humanLimbFrameOrthogonal([0, 0, -4], [0, 0, 1]), [0, 0, 0]);
  });
});

function near(actual: readonly number[], expected: readonly number[]): void {
  actual.forEach((value: number, k: number): void =>
    assert.ok(Math.abs(value - expected[k]!) <= TOLERANCE, `${actual} vs ${expected}`),
  );
}
