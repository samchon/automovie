import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import {
  addMotionKeyFractions,
  makeMotionKeyFraction,
  MOTION_KEY_ZERO,
  toMotionKeyFraction,
} from "../../exact-polynomials/motionKeyFraction";
import { makimaMotionKeyTangent } from "./makimaMotionKeyTangent";

const n = (value: number) => toMotionKeyFraction(value);

describe("makimaMotionKeyTangent", () => {
  test("weights each inner slope by |Δ| + |Σ|/2 of the opposite pair", () => {
    // w(d, c) = 0 + 3 and w(b, a) = 0 + 1, so (3·1 + 1·3) / 4.
    assert.equal(makimaMotionKeyTangent(n(1), n(1), n(3), n(3)), 1.5);
    // w(d, c) = 1 + 5/2 and w(b, a) = 1 + 1/2, so (3.5·1 + 1.5·2) / 5.
    assert.equal(makimaMotionKeyTangent(n(0), n(1), n(2), n(3)), 1.3);
  });

  test("keeps a constant slope and averages when both weights vanish", () => {
    assert.equal(makimaMotionKeyTangent(n(2), n(2), n(2), n(2)), 2);
    assert.equal(makimaMotionKeyTangent(MOTION_KEY_ZERO, MOTION_KEY_ZERO, MOTION_KEY_ZERO, MOTION_KEY_ZERO), 0);
  });

  test("saturates a fit that rounds past binary64", () => {
    const huge = addMotionKeyFractions(n(Number.MAX_VALUE), n(Number.MAX_VALUE));
    const negative = addMotionKeyFractions(n(-Number.MAX_VALUE), n(-Number.MAX_VALUE));
    assert.equal(makimaMotionKeyTangent(huge, huge, huge, huge), Number.MAX_VALUE);
    assert.equal(makimaMotionKeyTangent(negative, negative, negative, negative), -Number.MAX_VALUE);
    assert.equal(makimaMotionKeyTangent(makeMotionKeyFraction(1n), makeMotionKeyFraction(1n), makeMotionKeyFraction(1n), makeMotionKeyFraction(1n)), 1);
  });
});
