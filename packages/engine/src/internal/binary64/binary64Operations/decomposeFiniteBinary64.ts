import { type IAutoMovieBinary64Dyadic } from "@automovie/interface";

/**
 * Decompose a finite binary64 value exactly into `significand * 2 ** exponent`.
 *
 * Normal values include the implicit leading bit. Subnormals and both zeros use
 * exponent -1074.
 */
export function decomposeFiniteBinary64(
  value: number,
): IAutoMovieBinary64Dyadic {
  const view: DataView = new DataView(new ArrayBuffer(8));
  view.setFloat64(0, value, false);
  const bits: bigint = view.getBigUint64(0, false);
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
