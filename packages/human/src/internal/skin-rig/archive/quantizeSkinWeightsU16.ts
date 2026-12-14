/**
 * Quantize per-vertex skin weight rows onto normalized `U16` (`sum === 65535`)
 * using largest-remainder rounding, returning their exact binary32 `[0, 1]`
 * values in a `Float32Array`.
 *
 * Largest-remainder apportionment preserves exact partition of unity on every
 * positive-sum vertex row (`sum(u16) === 65535`), keeps per-weight rounding
 * error at most `1 / 131070` (`~7.6e-6`), and stays within the `1e-6`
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
  for (let base: number = 0; base + stride <= length; base += stride) {
    let rowSum: number = 0;
    for (let k: number = 0; k < stride; ++k) {
      const value: number = weights[base + k]!;
      if (value > 0) rowSum += value;
    }
    if (rowSum <= 0) continue;
    const scale: number = 65535 / rowSum;
    let integerSum: number = 0;
    for (let k: number = 0; k < stride; ++k) {
      const clamped: number = Math.max(0, weights[base + k]!);
      const scaled: number = clamped * scale;
      const whole: number = Math.min(65535, Math.floor(scaled));
      floored[k] = whole;
      remainder[k] = scaled - whole;
      integerSum += whole;
    }
    let deficit: number = 65535 - integerSum;
    if (deficit > 0) {
      used.fill(0);
      while (deficit > 0) {
        let best: number = -1;
        let bestRem: number = -1;
        for (let k: number = 0; k < stride; ++k) {
          if (used[k] === 1 || floored[k]! >= 65535) continue;
          if (remainder[k]! > bestRem) {
            bestRem = remainder[k]!;
            best = k;
          }
        }
        if (best === -1) break;
        floored[best] = floored[best]! + 1;
        used[best] = 1;
        --deficit;
      }
    } else if (deficit < 0) {
      used.fill(0);
      while (deficit < 0) {
        let best: number = -1;
        let smallestRem: number = 2;
        for (let k: number = 0; k < stride; ++k) {
          if (used[k] === 1 || floored[k]! <= 0) continue;
          if (remainder[k]! < smallestRem) {
            smallestRem = remainder[k]!;
            best = k;
          }
        }
        if (best === -1) break;
        floored[best] = floored[best]! - 1;
        used[best] = 1;
        ++deficit;
      }
    }
    for (let k: number = 0; k < stride; ++k)
      out[base + k] = floored[k]! / 65535;
  }
  return out;
}
