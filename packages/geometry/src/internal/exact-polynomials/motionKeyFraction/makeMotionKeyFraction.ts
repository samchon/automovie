import type { IMotionKeyFraction } from "./IMotionKeyFraction";
import { MOTION_KEY_ZERO } from "./MOTION_KEY_ZERO";
import { gcd } from "./gcd";

/** Make the reduced fraction `n/d` with a positive denominator. */
export function makeMotionKeyFraction(
  n: bigint,
  d: bigint = 1n,
): IMotionKeyFraction {
  if (n === 0n) return MOTION_KEY_ZERO;
  if (d === 1n) return { numerator: n, denominator: d };
  const divisor: bigint = gcd(n, d);
  if (divisor === 1n)
    return d < 0n
      ? { numerator: -n, denominator: -d }
      : { numerator: n, denominator: d };
  const signed: bigint = d < 0n ? -divisor : divisor;
  return { numerator: n / signed, denominator: d / signed };
}
