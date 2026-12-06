import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { MOTION_KEY_ZERO, makeMotionKeyFraction } from "../../exact-polynomials/motionKeyFraction";
import { dotMotionKeyFractions } from "./dotMotionKeyFractions";

describe("dotMotionKeyFractions", () => {
  test("sums exact products where binary64 would round", () => {
    const third = makeMotionKeyFraction(1n, 3n);
    assert.deepEqual(
      dotMotionKeyFractions([third, makeMotionKeyFraction(2n)], [makeMotionKeyFraction(3n), makeMotionKeyFraction(1n, 2n)]),
      makeMotionKeyFraction(2n),
    );
    assert.deepEqual(dotMotionKeyFractions([third, third, third], [third, third, third]), third);
  });

  test("reads zero for empty vectors", () => {
    assert.deepEqual(dotMotionKeyFractions([], []), MOTION_KEY_ZERO);
  });
});
