import type { IMotionKeyFraction } from "./IMotionKeyFraction";
import { MOTION_KEY_ZERO } from "./MOTION_KEY_ZERO";
import { gcd } from "./gcd";
import { makeMotionKeyFraction } from "./makeMotionKeyFraction";
import { multiplyMotionKeyFractions } from "./multiplyMotionKeyFractions";

/** Multiply a fraction by `n/d`. */
export function scaleMotionKeyFraction(
  a: IMotionKeyFraction,
  n: bigint,
  d: bigint = 1n,
): IMotionKeyFraction {
  if (a.numerator === 0n || n === 0n) return MOTION_KEY_ZERO;
  if (d !== 1n)
    return multiplyMotionKeyFractions(a, makeMotionKeyFraction(n, d));
  if (n === 1n) return a;
  if (n === -1n) return { numerator: -a.numerator, denominator: a.denominator };
  if (a.denominator === 1n)
    return { numerator: a.numerator * n, denominator: 1n };
  const reduction: bigint = gcd(n, a.denominator);
  if (reduction === 1n)
    return { numerator: a.numerator * n, denominator: a.denominator };
  return {
    numerator: a.numerator * (n / reduction),
    denominator: a.denominator / reduction,
  };
}
