import type { IPreparedFrameClock } from "./IPreparedFrameClock";

// Both public boundary forms are monotone. Lower-bound search each one
// independently because large indices may alias after either division.
export function exactFrameCount(clock: IPreparedFrameClock, duration: number): number | null {
  const fps: number = clock.rate.numerator / clock.rate.denominator;
  let match: number | null = null;
  for (const time of [(i: number): number => clock.seconds(i)!, (i: number): number => i / fps]) {
    let low: number = 1;
    let high: number = Number.MAX_SAFE_INTEGER;
    while (low < high) {
      const mid: number = low + Math.floor((high - low) / 2);
      if (time(mid) < duration) low = mid + 1;
      else high = mid;
    }
    if (time(low) !== duration) continue;
    if ((low < Number.MAX_SAFE_INTEGER && time(low + 1) === duration) ||
      (match !== null && match !== low)) return null;
    match = low;
  }
  return match;
}
