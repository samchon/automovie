import { type IAutoMovieBinary64Dyadic } from "@automovie/interface";

const BINARY64_BUFFER: ArrayBuffer = new ArrayBuffer(8);
const BINARY64_FLOAT: Float64Array = new Float64Array(BINARY64_BUFFER);
const BINARY64_BITS: BigUint64Array = new BigUint64Array(BINARY64_BUFFER);
const FRACTION_MASK: bigint = (1n << 52n) - 1n;
const IMPLICIT_BIT: bigint = 1n << 52n;

/**
 * Decompose a finite binary64 value exactly into `significand * 2 ** exponent`.
 *
 * Normal values include the implicit leading bit. Subnormals and both zeros use
 * exponent -1074.
 */
export function decomposeFiniteBinary64(
  value: number,
): IAutoMovieBinary64Dyadic {
  if (value === 0) return { significand: 0n, exponent: -1074 };
  BINARY64_FLOAT[0] = value;
  const bits: bigint = BINARY64_BITS[0]!;
  const biasedExponent: number = Number((bits >> 52n) & 0x7ffn);
  const fraction: bigint = bits & FRACTION_MASK;
  // IEEE 754 binary64 normals have an implicit leading bit. Subnormals share
  // the least exponent, including signed zero.
  const significand: bigint =
    biasedExponent === 0 ? fraction : fraction | IMPLICIT_BIT;
  return {
    significand: bits >> 63n === 0n ? significand : -significand,
    exponent: biasedExponent === 0 ? -1074 : biasedExponent - 1075,
  };
}
