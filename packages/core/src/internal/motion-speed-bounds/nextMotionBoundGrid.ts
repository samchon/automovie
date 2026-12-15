import type { AutoMovieCoreMotionBound } from "../../geometry/intersection/AutoMovieCoreMotionBound";

/**
 * The first grid index after `at` that a covered window's travel bound cannot
 * skip with clearance `gap`, by bisection on the increasing grid.
 */
export function nextMotionBoundGrid(
  bound: AutoMovieCoreMotionBound.IWindow,
  grid: readonly number[],
  at: number,
  gap: number,
): number {
  const until: number | undefined = bound.advance(grid[at]!, gap);
  if (until === undefined) return at + 1;
  let lo: number = at + 1;
  let hi: number = grid.length;
  while (lo < hi) {
    const mid: number = lo + Math.floor((hi - lo) / 2);
    if (grid[mid]! <= bound.interval.end && grid[mid]! < until) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}
