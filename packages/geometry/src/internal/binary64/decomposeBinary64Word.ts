import type { IAutoMovieBinary64Dyadic } from "@automovie/interface";

const FRACTION_MASK: bigint = (1n << 52n) - 1n;
const IMPLICIT_BIT: bigint = 1n << 52n;

/** Read the signed significand and exponent of a finite IEEE 754 word. */
export function decomposeBinary64Word(bits: bigint): IAutoMovieBinary64Dyadic {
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
