import { type IAutoMovieBinary64Dyadic } from "@automovie/interface";

/**
 * Decompose a finite binary64 number exactly into a signed integer
 * significand and a power-of-two exponent.
 *
 * The value equals `significand * 2 ** exponent` without rounding. Normal
 * values include the implicit leading bit; subnormals and both zeros use
 * exponent -1074. Exact predicates place several decompositions on one dyadic
 * grid to compare or combine them with integer arithmetic.
 *
 * @param value A finite number. NaN and infinities have no dyadic value.
 * @returns The exact dyadic decomposition.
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
