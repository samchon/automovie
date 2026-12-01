import type { IAutoMovieBinary64Dyadic } from "@automovie/interface";

/*
 * Decode a finite double as a signed integer times a power of two.
 *
 * Exact orientation, in-circle, mesh topology, mesh transform, cofactor and
 * Recovery affine-box predicates share this IEEE 754 binary64 bit decoding.
 * Each keeps its own grid placement, sign rule and outward rounding. Callers
 * admit finiteness first: an infinity or NaN would decode its reserved
 * exponent as an ordinary one.
 */
export function decomposeFiniteBinary64Math(
  value: number,
): IAutoMovieBinary64Dyadic {
  VIEW.setFloat64(0, value, false);
  const bits: bigint = VIEW.getBigUint64(0, false);
  const biasedExponent: number = Number((bits >> 52n) & 0x7ffn);
  const fraction: bigint = bits & ((1n << 52n) - 1n);
  // IEEE 754 binary64 normals have an implicit leading bit. Subnormals share
  // the least exponent, including signed zero.
  const significand: bigint =
    biasedExponent === 0 ? fraction : fraction | (1n << 52n);
  return {
    significand: bits >> 63n === 0n ? significand : -significand,
    exponent: biasedExponent === 0 ? -1074 : biasedExponent - 1075,
  };
}

// Each call writes and reads this cell synchronously without user callbacks.
const VIEW: DataView = new DataView(new ArrayBuffer(8));
