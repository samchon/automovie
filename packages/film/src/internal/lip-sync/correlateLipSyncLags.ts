import type { IMeasureLipSyncLagBest } from "./IMeasureLipSyncLagBest";

/**
 * Find the best integer lag over `[-reach, +reach]` in order `0, -1, +1, ...`
 * with strict greater-than updates and ascending time-order summation.
 *
 * When unread gaps dominate (`validCount * 2 < length` and `reach > 0`),
 * collects increasing valid indices once in `O(length)` and advances monotone
 * lag bounds in `O(length + reach * validCount)` instead of scanning every
 * gap across every lag. Dense series keep the contiguous loop with zero
 * auxiliary index storage.
 */
export function correlateLipSyncLags(
  channel: ArrayLike<number>,
  level: ArrayLike<number>,
  gaps: ArrayLike<number>,
  length: number,
  reach: number,
  unread: number,
): IMeasureLipSyncLagBest {
  let best: IMeasureLipSyncLagBest = {
    lag: 0,
    correlation: -Infinity,
    samples: 0,
  };
  const validCount: number = length - unread;
  if (reach > 0 && validCount * 2 < length) {
    const valid: Int32Array = new Int32Array(validCount);
    let vLen: number = 0;
    for (let t: number = 0; t < length; ++t)
      if (!gaps[t]) valid[vLen++] = t;
    // Lag 0
    if (vLen > 0) {
      let sum: number = 0;
      for (let k: number = 0; k < vLen; ++k) {
        const t: number = valid[k]!;
        sum += channel[t]! * level[t]!;
      }
      const correlation: number = sum / vLen;
      if (correlation > best.correlation)
        best = { lag: 0, correlation, samples: vLen };
    }
    let negStart: number = 0;
    let posEnd: number = vLen;
    for (let step: number = 1; step <= reach; ++step) {
      // Negative lag (-step): t in [step, length)
      while (negStart < vLen && valid[negStart]! < step) ++negStart;
      const negCount: number = vLen - negStart;
      if (negCount > 0) {
        let sum: number = 0;
        for (let k: number = negStart; k < vLen; ++k) {
          const t: number = valid[k]!;
          sum += channel[t]! * level[t - step]!;
        }
        const correlation: number = sum / negCount;
        if (correlation > best.correlation)
          best = { lag: -step, correlation, samples: negCount };
      }
      // Positive lag (+step): t in [0, length - step)
      const posLimit: number = length - step;
      while (posEnd > 0 && valid[posEnd - 1]! >= posLimit) --posEnd;
      if (posEnd > 0) {
        let sum: number = 0;
        for (let k: number = 0; k < posEnd; ++k) {
          const t: number = valid[k]!;
          sum += channel[t]! * level[t + step]!;
        }
        const correlation: number = sum / posEnd;
        if (correlation > best.correlation)
          best = { lag: step, correlation, samples: posEnd };
      }
    }
    return best;
  }

  for (let step: number = 0; step <= reach; ++step)
    for (const lag of step === 0 ? [0] : [-step, step]) {
      let sum: number = 0;
      let count: number = 0;
      for (
        let t: number = Math.max(0, -lag);
        t < Math.min(length, length - lag);
        ++t
      ) {
        if (gaps[t]) continue;
        sum += channel[t]! * level[t + lag]!;
        ++count;
      }
      const correlation: number = count === 0 ? -Infinity : sum / count;
      if (correlation > best.correlation)
        best = { lag, correlation, samples: count };
    }
  return best;
}
