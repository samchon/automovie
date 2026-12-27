import { quantizeSkinWeightRowU16 } from "./quantizeSkinWeightRowU16";

/**
 * Quantize per-vertex skin weight rows onto normalized `U16` (`sum === 65535`)
 * using largest-remainder rounding, returning their exact binary32 `[0, 1]`
 * values in a `Float32Array`.
 *
 * Largest-remainder apportionment preserves exact partition of unity on every
 * positive-sum vertex row (`sum(u16) === 65535`). Each normalized share
 * gets its floor or ceiling in integer units. The four quarters cannot all
 * round to 16384. The decoded sum stays within the `1e-6`
 * admission tolerance after binary32 rounding (`<= 2.4e-7` over eight slots).
 * Each emitted `Math.fround(q / 65535)` maps back to the exact integer `q`
 * under `Math.round(w * 65535)`, so preparation and archive decode match bit
 * for bit.
 */
export function quantizeSkinWeightsU16(
  weights: ArrayLike<number>,
  stride: number,
): Float32Array {
  const length: number = weights.length;
  const out: Float32Array = new Float32Array(length);
  const floored: Int32Array = new Int32Array(stride);
  const remainder: Float64Array = new Float64Array(stride);
  const used: Uint8Array = new Uint8Array(stride);
  for (let base: number = 0; base + stride <= length; base += stride)
    quantizeSkinWeightRowU16(
      weights,
      out,
      base,
      stride,
      floored,
      remainder,
      used,
    );
  return out;
}
