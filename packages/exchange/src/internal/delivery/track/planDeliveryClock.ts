import type { IDelayedClock } from "./IDelayedClock";

/** Round the times of one shot to float32 on the file clock and coalesce collisions. */
export function planDeliveryClock(times: ArrayLike<number>, lead: number): IDelayedClock {
  let drift = { seconds: 0, at: 0 };
  const unique: number[] = [];
  const runs: [number, number][] = [];
  let dropped: number = 0;
  let firstDroppedAt: number = 0;
  let firstMergedTo: number = 0;
  for (let i: number = 0; i < times.length; ++i) {
    const second: number = lead + times[i]!;
    const rounded: number = Math.fround(second);
    const error: number = Math.abs(rounded - second);
    if (error > drift.seconds) drift = { seconds: error, at: second };
    if (unique.length > 0 && rounded <= unique[unique.length - 1]!) {
      if (dropped === 0) {
        firstDroppedAt = lead + times[runs[runs.length - 1]![1]]!;
        firstMergedTo = unique[unique.length - 1]!;
      }
      runs[runs.length - 1]![1] = i;
      ++dropped;
    } else {
      unique.push(rounded);
      runs.push([i, i]);
    }
  }
  return {
    lead, drift,
    originalCount: times.length,
    times: Float32Array.from(unique),
    runs,
    dropped,
    firstDroppedAt,
    firstMergedTo,
  };
}
