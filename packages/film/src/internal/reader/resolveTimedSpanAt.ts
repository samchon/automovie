import type { AutoMovieCompilerSide } from "@automovie/interface";

/**
 * Locate the active timed span at `second` over sorted non-decreasing `from`
 * starts in `O(log S)` time (`#9039`).
 *
 * - `"right"` (or `undefined`): last entry with `entry.from <= second`.
 * - `"left"`: last entry with `entry.from < second`.
 * - Returns `null` when `spans` is empty or `second` precedes the first span
 *   (initial layout fallback).
 * - Preserves declaration order among exact `from` ties.
 */
export function resolveTimedSpanAt<T extends { readonly from: number }>(
  spans: readonly T[],
  second: number,
  side?: AutoMovieCompilerSide,
  onVisit?: (index: number) => void,
): T | null {
  let lo: number = 0;
  let hi: number = spans.length;
  while (lo < hi) {
    const mid: number = (lo + hi) >>> 1;
    onVisit?.(mid);
    const entry: T = spans[mid]!;
    if (side === "left" ? entry.from < second : entry.from <= second) {
      lo = mid + 1;
    } else {
      hi = mid;
    }
  }
  const idx: number = lo - 1;
  return idx >= 0 ? spans[idx]! : null;
}
