import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  addMotionKeyFractions,
  type IMotionKeyFraction,
  makeMotionKeyFraction,
  MOTION_KEY_ZERO,
  toMotionKeyFraction,
} from "../../exact-polynomials/motionKeyFraction";
import { makimaMotionKeyTangent } from "./makimaMotionKeyTangent";

function n(value: number): IMotionKeyFraction {
  return toMotionKeyFraction(value);
}

describe("makimaMotionKeyTangent", (): void => {
  test("mixes signed slopes with four different denominators before rounding once", (): void => {
    // Opposite weights are 31/70 and 7/12. Their weighted slopes sum
    // to 36/420 and the weights to 431/420.
    const slopes: readonly [IMotionKeyFraction, IMotionKeyFraction, IMotionKeyFraction, IMotionKeyFraction] = [
      makeMotionKeyFraction(-1n, 2n),
      makeMotionKeyFraction(-1n, 3n),
      makeMotionKeyFraction(2n, 5n),
      makeMotionKeyFraction(3n, 7n),
    ] as const;
    // Both expressions round the exact rational once to nearest binary64.
    assert.ok(nclose(makimaMotionKeyTangent(...slopes), 36 / 431, 0));
  });

  test("equal weights cancel extreme slopes before rounding and preserve half-way ties", (): void => {
    // Alternating slopes give identical weights and therefore their mean.
    const large: IMotionKeyFraction = makeMotionKeyFraction(1n << 1024n);
    const opposite: IMotionKeyFraction = makeMotionKeyFraction(1n - (1n << 1024n));
    assert.ok(nclose(makimaMotionKeyTangent(opposite, large, opposite, large), 0.5, 0));
    const first: IMotionKeyFraction = n(Number.MIN_VALUE);
    const second: IMotionKeyFraction = n(2 * Number.MIN_VALUE);
    assert.ok(nclose(makimaMotionKeyTangent(first, second, first, second), 2 * Number.MIN_VALUE, 0));
    const below: IMotionKeyFraction = n(-Number.MIN_VALUE);
    assert.ok(Object.is(makimaMotionKeyTangent(below, MOTION_KEY_ZERO, below, MOTION_KEY_ZERO), -0));
  });

  test("weights each inner slope by |Δ| + |Σ|/2 of the opposite pair", (): void => {
    // w(d, c) = 0 + 3 and w(b, a) = 0 + 1, so (3·1 + 1·3) / 4.
    assert.equal(makimaMotionKeyTangent(n(1), n(1), n(3), n(3)), 1.5);
    // w(d, c) = 1 + 5/2 and w(b, a) = 1 + 1/2, so (3.5·1 + 1.5·2) / 5.
    assert.equal(makimaMotionKeyTangent(n(0), n(1), n(2), n(3)), 1.3);
  });

  test("keeps a constant slope and averages when both weights vanish", (): void => {
    assert.equal(makimaMotionKeyTangent(n(2), n(2), n(2), n(2)), 2);
    assert.equal(makimaMotionKeyTangent(MOTION_KEY_ZERO, MOTION_KEY_ZERO, MOTION_KEY_ZERO, MOTION_KEY_ZERO), 0);
  });

  test("saturates a fit that rounds past binary64", (): void => {
    const huge: IMotionKeyFraction = addMotionKeyFractions(n(Number.MAX_VALUE), n(Number.MAX_VALUE));
    const negative: IMotionKeyFraction = addMotionKeyFractions(n(-Number.MAX_VALUE), n(-Number.MAX_VALUE));
    assert.equal(makimaMotionKeyTangent(huge, huge, huge, huge), Number.MAX_VALUE);
    assert.equal(makimaMotionKeyTangent(negative, negative, negative, negative), -Number.MAX_VALUE);
    assert.equal(makimaMotionKeyTangent(makeMotionKeyFraction(1n), makeMotionKeyFraction(1n), makeMotionKeyFraction(1n), makeMotionKeyFraction(1n)), 1);
  });
});
