import { type IMotionKeyFraction } from "../motionKeyFraction";
import { bitLength } from "../motionKeyFraction/bitLength";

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
  // Every unit-grid probe is dyadic. Its successive denominator powers
  // only move the coefficient bits, including for subnormal probes.
  if (p.length > 2 && (x.denominator & (x.denominator - 1n)) === 0n) {
    const width: bigint = BigInt(bitLength(x.denominator) - 1);
    let shift: bigint = width;
    for (let i: number = p.length - 2; i >= 0; --i) {
      value = value * x.numerator + (p[i]! << shift);
      shift += width;
    }
    return value;
  }
  let denominator: bigint = 1n;
  for (let i: number = p.length - 2; i >= 0; --i) {
    denominator *= x.denominator;
    value = value * x.numerator + p[i]! * denominator;
  }
  return value;
}
