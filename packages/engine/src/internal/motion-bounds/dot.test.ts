import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { roundMotionKeyFraction, toMotionKeyFraction } from "../exact-polynomials/motionKeyFraction";
import { dot } from "./dot";
import { vector } from "./vector";

describe("dot", () => {
  test("sums the componentwise products exactly", () => {
    assert.equal(roundMotionKeyFraction(dot(vector({ x: 1, y: 2, z: 3 }), vector({ x: 4, y: -5, z: 6 }))), 12);
    assert.equal(roundMotionKeyFraction(dot(vector({ x: 1, y: 0, z: 0 }), vector({ x: 0, y: 7, z: 0 }))), 0);
  });

  test("keeps a sum that binary64 rounds away", () => {
    // 0.1 * 0.1 + 0.2 * 0.2 in exact binary fractions is not 0.05 in binary64.
    const exact = dot(vector({ x: 0.1, y: 0.2, z: 0 }), vector({ x: 0.1, y: 0.2, z: 0 }));
    const sum = toMotionKeyFraction(0.1 * 0.1 + 0.2 * 0.2);
    assert.ok(exact.numerator * sum.denominator !== sum.numerator * exact.denominator);
  });
});
