import type { IMotionKeyFraction } from "./IMotionKeyFraction";

/** Compare two fractions, returning -1, 0 or 1. */
export function compareMotionKeyFractions(
  a: IMotionKeyFraction,
  b: IMotionKeyFraction,
): number {
  const difference: bigint = a.denominator === b.denominator
    ? a.numerator - b.numerator
    : a.numerator * b.denominator - b.numerator * a.denominator;
  return difference > 0n ? 1 : difference < 0n ? -1 : 0;
}
