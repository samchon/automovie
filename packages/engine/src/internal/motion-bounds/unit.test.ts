import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { roundMotionKeyFraction, toMotionKeyFraction } from "../exact-polynomials/motionKeyFraction";
import { unit } from "./unit";

describe("unit", () => {
  test("clamps a line parameter to [0, 1]", () => {
    assert.equal(roundMotionKeyFraction(unit(toMotionKeyFraction(-0.5))), 0);
    assert.equal(roundMotionKeyFraction(unit(toMotionKeyFraction(0.375))), 0.375);
    assert.equal(roundMotionKeyFraction(unit(toMotionKeyFraction(7))), 1);
  });
});
