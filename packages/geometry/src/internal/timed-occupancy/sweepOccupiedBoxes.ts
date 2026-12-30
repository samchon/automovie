import type { IAutoMovieTimedOccupancy } from "@automovie/interface";

export function sweepOccupiedBoxes(
  items: IAutoMovieTimedOccupancy.IItem[],
  visit: (
    a: IAutoMovieTimedOccupancy.IItem,
    b: IAutoMovieTimedOccupancy.IItem,
  ) => void,
  temporalPairs: number = Infinity,
): boolean {
  let axis: "x" | "y" | "z" = "x";
  let best: number = -Infinity;
  for (const key of ["x", "y", "z"] as const) {
    let lastStart: number = -Infinity;
    let firstEnd: number = Infinity;
    for (const { bounds } of items) {
      lastStart = Math.max(lastStart, bounds.min[key]);
      firstEnd = Math.min(firstEnd, bounds.max[key]);
    }
    const gap: number = lastStart - firstEnd;
    if (gap > best) {
      best = gap;
      axis = key;
    }
  }
  if (best <= 0) return false;
  const ordered = items.map((item) => ({
    item, low: item.bounds.min[axis], high: item.bounds.max[axis],
  })).sort((a, b) => a.low - b.low);
  // A large spatial gap does not imply fewer candidates than a time
  // sweep. Count without touching a pair before committing to this axis.
  const stops: Uint32Array = new Uint32Array(ordered.length);
  let candidates: number = 0;
  for (let i: number = 0; i + 1 < ordered.length; ++i) {
    const limit: number = ordered[i]!.high;
    if (limit < ordered[i + 1]!.low) continue;
    let low: number = i + 2;
    let high: number = ordered.length;
    while (low < high) {
      const mid: number = low + Math.floor((high - low) / 2);
      if (ordered[mid]!.low <= limit) low = mid + 1;
      else high = mid;
    }
    stops[i] = low;
    candidates += low - i - 1;
    if (candidates >= temporalPairs) return false;
  }
  for (let i: number = 0; i + 1 < ordered.length; ++i)
    for (let j: number = i + 1; j < stops[i]!; ++j)
      visit(ordered[i]!.item, ordered[j]!.item);
  return true;
}
