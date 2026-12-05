import type { IMotionKeyFraction } from "./IMotionKeyFraction";
import { makeMotionKeyFraction } from "./makeMotionKeyFraction";
import { gcd } from "./gcd";
import { MOTION_KEY_ZERO } from "./MOTION_KEY_ZERO";

/** Add two fractions into a reduced fraction. */
export function addMotionKeyFractions(
  a: IMotionKeyFraction,
  b: IMotionKeyFraction,
): IMotionKeyFraction {
  if (a.numerator === 0n) return b;
  if (b.numerator === 0n) return a;
  if (a.denominator === b.denominator)
    return makeMotionKeyFraction(a.numerator + b.numerator, a.denominator);
  // CPython v3.13.0 Lib/fractions.py (_add): only the common part of
  // the original denominators can still divide the combined numerator.
  const common: bigint = gcd(a.denominator, b.denominator);
  const left: bigint = a.denominator / common;
  const right: bigint = b.denominator / common;
  const numerator: bigint = a.numerator * right + b.numerator * left;
  if (numerator === 0n) return MOTION_KEY_ZERO;
  const reduction: bigint = gcd(numerator, common);
  return {
    numerator: numerator / reduction,
    denominator: left * (b.denominator / reduction),
  };
}
