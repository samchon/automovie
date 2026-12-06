import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { makeMotionKeyFraction } from "../../exact-polynomials/motionKeyFraction";
import { extrapolateMotionKeySlope } from "./extrapolateMotionKeySlope";

describe("extrapolateMotionKeySlope", () => {
  test("reflects the next slope through the edge slope", () => {
    assert.deepEqual(
      extrapolateMotionKeySlope(makeMotionKeyFraction(3n), makeMotionKeyFraction(1n)),
      makeMotionKeyFraction(5n),
    );
    assert.deepEqual(
      extrapolateMotionKeySlope(makeMotionKeyFraction(1n, 2n), makeMotionKeyFraction(1n, 3n)),
      makeMotionKeyFraction(2n, 3n),
    );
  });
});
