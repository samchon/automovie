import { type IMotionKeyFraction } from "../motionKeyFraction";

/**
 * Evaluate an integer polynomial at a fraction, times the denominator to the
 * degree.
 *
 * The result has the sign of the polynomial's value.
 */
export function evaluate(p: readonly bigint[], x: IMotionKeyFraction): bigint {
  if (x.denominator === 1n && x.numerator === 0n) return p[0]!;
  let value: bigint = p.at(-1)!;
  if (x.denominator === 1n && x.numerator === 1n) {
    for (let i: number = p.length - 2; i >= 0; --i) value += p[i]!;
    return value;
  }
  let denominator: bigint = 1n;
  for (let i: number = p.length - 2; i >= 0; --i) {
    denominator *= x.denominator;
    value = value * x.numerator + p[i]! * denominator;
  }
  return value;
}
