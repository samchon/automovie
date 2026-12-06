import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { pointDistance } from "./pointDistance";

/** Relative rounding of a scaled square root. */
const ROUNDING: number = 4 * Number.EPSILON;

describe("pointDistance", () => {
  test("measures a 2-3-6 offset as 7", () => {
    const d: number = pointDistance({ x: 1, y: 1, z: 1 }, { x: 3, y: 4, z: 7 });
    assert.ok(Math.abs(d / 7 - 1) <= ROUNDING);
  });

  test("is symmetric and zero between a point and itself", () => {
    const a = { x: 0.1, y: -2, z: 5 };
    const b = { x: -3, y: 0.5, z: 1 };
    assert.equal(pointDistance(a, b), pointDistance(b, a));
    assert.equal(pointDistance(a, a), 0);
  });

  test("does not overflow where the sum of squares would", () => {
    // 3e200 and 4e200 apart lie 5e200 apart, though their squares overflow.
    const d: number = pointDistance({ x: 0, y: 0, z: 0 }, { x: 3e200, y: 4e200, z: 0 });
    assert.ok(Math.abs(d / 5e200 - 1) <= ROUNDING);
  });
});
