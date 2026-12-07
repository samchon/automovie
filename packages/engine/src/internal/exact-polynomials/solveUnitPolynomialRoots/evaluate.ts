import { type IMotionKeyFraction } from "../motionKeyFraction";

/**
 * Evaluate an integer polynomial at a fraction, times the denominator to the
 * degree.
 *
 * The result has the sign of the polynomial's value.
 */
export function evaluate(p: readonly bigint[], x: IMotionKeyFraction): bigint {
  let value: bigint = p.at(-1)!;
  let denominator: bigint = 1n;
  for (let i: number = p.length - 2; i >= 0; --i) {
    denominator *= x.denominator;
    value = value * x.numerator + p[i]! * denominator;
  }
  return value;
}
