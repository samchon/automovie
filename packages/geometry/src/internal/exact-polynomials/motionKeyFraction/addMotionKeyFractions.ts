import type { IMotionKeyFraction } from "./IMotionKeyFraction";
import { MOTION_KEY_ZERO } from "./MOTION_KEY_ZERO";
import { gcd } from "./gcd";
import { makeMotionKeyFraction } from "./makeMotionKeyFraction";

/**
 * Add two fractions into a reduced fraction.
 *
 * @reference [CPython](https://github.com/python/cpython): the sum of two fractions
 */
export function addMotionKeyFractions(
  a: IMotionKeyFraction,
  b: IMotionKeyFraction,
): IMotionKeyFraction {
  if (a.numerator === 0n) return b;
  if (b.numerator === 0n) return a;
  if (a.denominator === b.denominator)
    return makeMotionKeyFraction(a.numerator + b.numerator, a.denominator);
  // CPython v3.13.0 Lib/fractions.py (_add): fast paths for unit or coprime
  // denominators, and otherwise only the common part of the original
  // denominators can still divide the combined numerator.
  if (a.denominator === 1n)
    return {
      numerator: a.numerator * b.denominator + b.numerator,
      denominator: b.denominator,
    };
  if (b.denominator === 1n)
    return {
      numerator: a.numerator + b.numerator * a.denominator,
      denominator: a.denominator,
    };
  const common: bigint = gcd(a.denominator, b.denominator);
  if (common === 1n)
    return {
      numerator: a.numerator * b.denominator + b.numerator * a.denominator,
      denominator: a.denominator * b.denominator,
    };
  const left: bigint = a.denominator / common;
  const right: bigint = b.denominator / common;
  const numerator: bigint = a.numerator * right + b.numerator * left;
  if (numerator === 0n) return MOTION_KEY_ZERO;
  const reduction: bigint = gcd(numerator, common);
  if (reduction === 1n) return { numerator, denominator: left * b.denominator };
  return {
    numerator: numerator / reduction,
    denominator: left * (b.denominator / reduction),
  };
}
