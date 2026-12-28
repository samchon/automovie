import type { IPreparedFrameClock } from "./IPreparedFrameClock";

// Both public boundary forms are monotone. Lower-bound search each one
// independently because large indices may alias after either division.
export function locateFrameCount(
  clock: IPreparedFrameClock,
  duration: number,
  fallback?: "floor" | "ceiling",
): { readonly frame: number | null; readonly exact: boolean } {
  const fps: number = clock.rate.numerator / clock.rate.denominator;
  const estimate: number = Math.round(duration * fps);
  let match: number | null = null;
  for (
    const time of
    [(i: number): number => clock.seconds(i)!, (i: number): number => i / fps]
  ) {
    let low: number = 1;
    let high: number = Number.MAX_SAFE_INTEGER;
    // Nearby indices establish a bracket for most edits. A wide clock
    // falls back to the full search whenever multiplication loses a slot.
    if (Number.isSafeInteger(estimate) && estimate > 0 && estimate < high &&
      time(estimate - 1) < duration && time(estimate + 1) > duration) {
      low = estimate;
      high = estimate;
    }
    while (low < high) {
      const mid: number = low + Math.floor((high - low) / 2);
      if (time(mid) < duration) low = mid + 1;
      else high = mid;
    }
    if (time(low) !== duration) continue;
    if ((low < Number.MAX_SAFE_INTEGER && time(low + 1) === duration) ||
      (match !== null && match !== low)) return { frame: null, exact: false };
    match = low;
  }
  if (match !== null) return { frame: match, exact: true };
  return {
    frame: fallback ? clock.frames(duration, fallback) : null,
    exact: false,
  };
}

export function exactFrameCount(
  clock: IPreparedFrameClock,
  duration: number,
  fallback?: "floor" | "ceiling",
): number | null {
  return locateFrameCount(clock, duration, fallback).frame;
}
