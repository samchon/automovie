/**
 * An exact finite binary64 value as a signed integer times a power of two.
 *
 * The value equals `significand * 2 ** exponent` with no rounding. A normal
 * value's significand includes the implicit leading bit, and every subnormal
 * value, including both zeros, uses exponent -1074.
 */
export interface IAutoMovieBinary64Dyadic {
  /** Signed integer significand; zero for either signed zero. */
  significand: bigint;

  /** Binary exponent of the significand's least significant bit. */
  exponent: number;
}
