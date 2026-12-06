import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import {
  addMotionKeyFractions,
  divideMotionKeyFractions,
  makeMotionKeyFraction,
  type IMotionKeyFraction,
} from "../../exact-polynomials/motionKeyFraction";
import { hermiteRateCoefficients } from "./hermiteRateCoefficients";

const k = (n: bigint, d: bigint = 1n): IMotionKeyFraction => makeMotionKeyFraction(n, d);

describe("hermiteRateCoefficients", () => {
  test("starts at m0, ends at m1 and averages to the slope", () => {
    for (const [slope, m0, m1] of [
      [k(1n), k(0n), k(0n)],
      [k(2n), k(3n), k(-1n, 2n)],
      [k(-5n, 3n), k(7n), k(1n, 9n)],
    ] as const) {
      const { a, b, c } = hermiteRateCoefficients(slope, m0, m1);
      assert.deepEqual(c, m0);
      assert.deepEqual(addMotionKeyFractions(addMotionKeyFractions(a, b), c), m1);
      // ∫₀¹ a u² + b u + c du = a/3 + b/2 + c
      assert.deepEqual(
        addMotionKeyFractions(addMotionKeyFractions(divideMotionKeyFractions(a, k(3n)), divideMotionKeyFractions(b, k(2n))), c),
        slope,
      );
    }
  });

  test("is constant when both tangents equal the slope", () => {
    const { a, b, c } = hermiteRateCoefficients(k(4n), k(4n), k(4n));
    assert.deepEqual([a, b, c], [k(0n), k(0n), k(4n)]);
  });
});
