import type { IMotionKeyFraction } from "./IMotionKeyFraction";
import { MOTION_KEY_ZERO } from "./MOTION_KEY_ZERO";
import { gcd } from "./gcd";

/** Multiply two fractions into a reduced fraction. */
export function multiplyMotionKeyFractions(
  a: IMotionKeyFraction,
  b: IMotionKeyFraction,
): IMotionKeyFraction {
  if (a.numerator === 0n || b.numerator === 0n) return MOTION_KEY_ZERO;
  if (a === b)
    return {
      numerator: a.numerator * a.numerator,
      denominator: a.denominator * a.denominator,
    };
  // CPython v3.13.0 Lib/fractions.py (_mul): cancel across the two
  // fractions before forming their products.
  const left: bigint = gcd(a.numerator, b.denominator);
  const right: bigint = gcd(b.numerator, a.denominator);
  return {
    numerator: (a.numerator / left) * (b.numerator / right),
    denominator: (a.denominator / right) * (b.denominator / left),
  };
}
