import type { IMotionKeyFraction } from "./IMotionKeyFraction";
import { gcd } from "./gcd";

/** Clear positive denominators before a fixed-degree integer sign computation. */
export function integerMotionKeyCoefficients(values: readonly IMotionKeyFraction[]): bigint[] {
  const denominator: bigint = values.reduce(
    (common: bigint, value: IMotionKeyFraction): bigint =>
      (common / gcd(common, value.denominator)) * value.denominator,
    1n,
  );
  return values.map(
    (value: IMotionKeyFraction): bigint =>
      value.numerator * (denominator / value.denominator),
  );
}
