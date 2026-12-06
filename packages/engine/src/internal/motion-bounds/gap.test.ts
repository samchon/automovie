import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { MOTION_KEY_ZERO, toMotionKeyFraction } from "../exact-polynomials/motionKeyFraction";
import { gap } from "./gap";
import type { IRoundState } from "./IRoundState";

function state(square: number, sign: number): IRoundState {
  return { square: toMotionKeyFraction(square), sign } as IRoundState;
}
function radius(r: number): [ReturnType<typeof toMotionKeyFraction>, ReturnType<typeof toMotionKeyFraction>] {
  return [toMotionKeyFraction(r), toMotionKeyFraction(r * r)];
}

describe("gap", () => {
  test("reads touching axes as no gap", () => {
    assert.deepEqual(gap(state(0, 0), ...radius(1)), [0, 0]);
  });

  test("reads an exact distance less the radius", () => {
    assert.deepEqual(gap(state(9, 1), ...radius(1)), [2, 2]);
    assert.deepEqual(gap(state(0.25, -1), ...radius(1.5)), [-1, -1]);
  });

  test("encloses an irrational distance between adjacent binary64 bounds", () => {
    const [lo, hi] = gap(state(2, 1), MOTION_KEY_ZERO, MOTION_KEY_ZERO);
    assert.ok(lo <= Math.SQRT2 && Math.SQRT2 <= hi && hi - lo <= 2 * Number.EPSILON);
  });

  test("keeps the sign of a gap the rounded norm hides", () => {
    // sqrt(1 + 2^-52) rounds down to 1, yet the separation from radius 1 is positive.
    const [lo, hi] = gap(state(1 + 2 ** -52, 1), ...radius(1));
    assert.ok(lo >= 0 && hi > 0);
    const [contact] = gap(state(1, 1), ...radius(1));
    assert.equal(contact, 0);
  });
});
