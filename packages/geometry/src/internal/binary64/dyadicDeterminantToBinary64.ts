import { roundDyadicQuotient } from "./binary64Operations/roundDyadicQuotient";

/**
 * Convert an exact dyadic determinant `det * 2^exponent` to a binary64 value
 * while strictly preserving its sign: `0n` maps to `0`, representable nonzero
 * values round to nearest-even, sub-MIN_VALUE nonzero magnitudes clamp to
 * `±Number.MIN_VALUE`, and overflowing magnitudes clamp to `±Number.MAX_VALUE`.
 */
export function dyadicDeterminantToBinary64(
  det: bigint,
  exponent: number,
): number {
  if (det === 0n) return 0;
  const negative: boolean = det < 0n;
  const absDet: bigint = negative ? -det : det;
  const rounded: number = roundDyadicQuotient(
    { significand: absDet, exponent },
    { significand: 1n, exponent: 0 },
  );
  const magnitude: number =
    rounded === 0
      ? Number.MIN_VALUE
      : rounded === Infinity
        ? Number.MAX_VALUE
        : rounded;
  return negative ? -magnitude : magnitude;
}
