import type { IMotionKeyFraction } from "./IMotionKeyFraction";
import { MOTION_KEY_ZERO } from "./MOTION_KEY_ZERO";
import { gcd } from "./gcd";

/**
 * Multiply two fractions into a reduced fraction.
 *
 * @reference [CPython](https://github.com/python/cpython): the product of two fractions
 */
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
  if (a.denominator === 1n && b.denominator === 1n)
    return {
      numerator: a.numerator * b.numerator,
      denominator: 1n,
    };
  // CPython v3.13.0 Lib/fractions.py (_mul): cancel across the two
  // fractions before forming their products.
  const left: bigint =
    b.denominator === 1n ? 1n : gcd(a.numerator, b.denominator);
  const right: bigint =
    a.denominator === 1n ? 1n : gcd(b.numerator, a.denominator);
  const na: bigint = left === 1n ? a.numerator : a.numerator / left;
  const nb: bigint = right === 1n ? b.numerator : b.numerator / right;
  const da: bigint = right === 1n ? a.denominator : a.denominator / right;
  const db: bigint = left === 1n ? b.denominator : b.denominator / left;
  return {
    numerator: na * nb,
    denominator: da * db,
  };
}
