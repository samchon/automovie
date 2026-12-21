/**
 * Quantize one skin weight row onto normalized `U16` (`sum === 65535`) using
 * largest-remainder apportionment, writing exact binary32 `[0, 1]` values
 * (`Math.fround(q / 65535)`).
 *
 * Shares the apportionment rule with `quantizeSkinWeightsU16` so row-level
 * updates during jaw redistribution produce the exact binary32 fixed points
 * that archive encoding and compaction preserve bit for bit. Preserves
 * descending weight order whenever `source` is already non-increasing.
 */
export function quantizeSkinWeightRowU16(
  source: ArrayLike<number>,
  target: number[] | Float32Array,
  offset: number,
  stride: number,
  floored: Int32Array = new Int32Array(stride),
  remainder: Float64Array = new Float64Array(stride),
  used: Uint8Array = new Uint8Array(stride),
): void {
  if (source[offset] === 1) {
    let exactUnit: boolean = true;
    for (let k: number = 1; k < stride; ++k) {
      if (source[offset + k] !== 0) {
        exactUnit = false;
        break;
      }
    }
    if (exactUnit) {
      if (source !== target) {
        target[offset] = 1;
        for (let k: number = 1; k < stride; ++k) target[offset + k] = 0;
      }
      return;
    }
  }
  let rowSum: number = 0;
  let positiveCount: number = 0;
  let singleSlot: number = -1;
  for (let k: number = 0; k < stride; ++k) {
    const value: number = source[offset + k]!;
    if (value > 0) {
      rowSum += value;
      ++positiveCount;
      singleSlot = k;
    }
  }
  if (rowSum <= 0) {
    for (let k: number = 0; k < stride; ++k) target[offset + k] = 0;
    return;
  }
  if (positiveCount === 1) {
    for (let k: number = 0; k < stride; ++k)
      target[offset + k] = k === singleSlot ? 1 : 0;
    return;
  }
  const scale: number = 65535 / rowSum;
  let integerSum: number = 0;
  for (let k: number = 0; k < stride; ++k) {
    const raw: number = source[offset + k]!;
    if (raw <= 0) {
      floored[k] = 0;
      remainder[k] = 0;
      continue;
    }
    const scaled: number = raw * scale;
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
        if (remainder[k]! <= smallestRem) {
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
  for (let k: number = 0; k < stride; ++k) {
    const f: number = floored[k]!;
    target[offset + k] = f === 0 ? 0 : Math.fround(f / 65535);
  }
}
