import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { makeMotionKeyFraction } from "../../exact-polynomials/motionKeyFraction";
import { squareMotionKeyFraction } from "./squareMotionKeyFraction";

describe("squareMotionKeyFraction", () => {
  test("squares exactly, including a negative fraction", () => {
    assert.deepEqual(squareMotionKeyFraction(makeMotionKeyFraction(-2n, 3n)), makeMotionKeyFraction(4n, 9n));
  });
});
