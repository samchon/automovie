import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { makeMotionKeyFraction as f } from "../exact-polynomials/motionKeyFraction";
import type { IFirstProjectilePlaneContactPlaneGap } from "./IFirstProjectilePlaneContactPlaneGap";
import { valueFirstProjectilePlaneContactAt } from "./valueFirstProjectilePlaneContactAt";

describe("valueFirstProjectilePlaneContactAt", () => {
  test("evaluates the gap quadratic exactly", () => {
    // -5t^2 + 3t + 1/2 at t = 3/5: -9/5 + 9/5 + 1/2
    const gap: IFirstProjectilePlaneContactPlaneGap = {
      quadratic: f(-5n),
      linear: f(3n),
      constant: f(1n, 2n),
      height: () => f(0n),
    };
    assert.deepEqual(valueFirstProjectilePlaneContactAt(gap, f(3n, 5n)), f(1n, 2n));
    assert.deepEqual(valueFirstProjectilePlaneContactAt(gap, f(0n)), f(1n, 2n));
    assert.deepEqual(valueFirstProjectilePlaneContactAt(gap, f(1n)), f(-3n, 2n));
  });
});
