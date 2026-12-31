import { overflowsBinary64 } from "../binary64/overflowsBinary64";
import {
  type IMotionKeyFraction,
  addMotionKeyFractions,
  multiplyMotionKeyFractions,
  roundMotionKeyFraction,
  scaleMotionKeyFraction,
  toMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";

/**
 * Evaluate the local polynomial or one of its derivatives in finite binary64.
 */
export function evaluatePchipPowers(
  c: readonly number[],
  offset: number,
  derivative: 0 | 1 | 2,
): number {
  const cubic: number = c[0]!;
  const quadratic: number = c[1]!;
  // Multiplying the differentiated powers first could combine opposite
  // infinities or multiply an overflowing coefficient by a zero offset.
  if (derivative !== 0 &&
    (Math.abs(cubic) > Number.MAX_VALUE / 6 || Math.abs(quadratic) > Number.MAX_VALUE / 2))
    return exactValue(c, offset, derivative);
  const result: number =
    derivative === 2
      ? 6 * cubic * offset + 2 * quadratic
      : derivative === 1
        ? (3 * cubic * offset + 2 * quadratic) * offset + c[2]!
        : ((cubic * offset + quadratic) * offset + c[2]!) * offset + c[3]!;
  // A Horner product can overflow before the next addition cancels it.
  return overflowsBinary64(result) ? exactValue(c, offset, derivative) : result;
}

/** Resolve an exceptional Horner chain over the stored binary64 coefficients. */
function exactValue(c: readonly number[], offset: number, order: 0 | 1 | 2): number {
  // Extrapolation can overflow the subtraction defining the local coordinate.
  if (overflowsBinary64(offset)) throw new Error("Spline evaluation must be finite");
  const x: IMotionKeyFraction = toMotionKeyFraction(offset);
  let value: IMotionKeyFraction = scaleMotionKeyFraction(
    toMotionKeyFraction(c[0]!), order === 2 ? 6n : order === 1 ? 3n : 1n,
  );
  for (let i: number = 1; i <= 3 - order; ++i) {
    const term: IMotionKeyFraction = toMotionKeyFraction(c[i]!);
    value = addMotionKeyFractions(
      multiplyMotionKeyFractions(value, x),
      i === 1 && order !== 0 ? scaleMotionKeyFraction(term, 2n) : term,
    );
  }
  const rounded: number = roundMotionKeyFraction(value);
  // Only an overflowing final answer is unrepresentable.
  if (overflowsBinary64(rounded)) throw new Error("Spline evaluation must be finite");
  return rounded;
}
