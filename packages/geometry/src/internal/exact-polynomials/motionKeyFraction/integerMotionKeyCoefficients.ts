import type { IMotionKeyFraction } from "./IMotionKeyFraction";
import { gcd } from "./gcd";

/**
 * Scale fractions by their least common denominator into integers.
 *
 * The ratios are kept, so an integer sign computation on the result matches the
 * fractions.
 */
export function integerMotionKeyCoefficients(
  values: readonly IMotionKeyFraction[],
): bigint[] {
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
