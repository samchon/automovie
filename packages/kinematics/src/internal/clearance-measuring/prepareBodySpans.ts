import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";

/**
 * Find the bodies named for one cut, in either order of the cuts.
 *
 * One span must cover the whole cut. When excluding a deferred body from
 * an earlier search, even a partial overlap matters, but touching an end
 * does not. Joining adjacent spans would change both decisions.
 */
export function prepareBodySpans(
  spans: readonly AutoMovieKinematicsClearanceMeasuring.ISpan[],
  mode: "cover" | "overlap" = "cover",
): (time: IAutoMovieMotionInterval) => ReadonlySet<number> {
  const overlap = mode === "overlap";
  let previous: IAutoMovieMotionInterval | undefined;
  let found = new Set<number>();
  if (!spans.length) return () => found;

  let rows = spans;
  let base = 1;
  let ends: Float64Array | undefined;
  return (time) => {
    if (previous && previous.start === time.start && previous.end === time.end) return found;
    const { start, end } = time;
    if (previous) found = new Set<number>();
    if (!previous || spans.length === 1) {
      // A single cut needs no index.
      for (const { interval, body } of spans)
        if (overlap
          ? interval.start < end && start < interval.end
          : interval.start <= start && end <= interval.end) found.add(body);
      previous = time;
      return found;
    }
    previous = time;
    if (!ends) {
      // In start order, the latest end in each subtree lets a search
      // skip expired spans even when a much longer one surrounds them.
      for (let i = 1; i < spans.length; ++i)
        if (spans[i]!.interval.start < spans[i - 1]!.interval.start) {
          rows = [...spans].sort((a, b) => a.interval.start - b.interval.start);
          break;
        }
      while (base < rows.length) base *= 2;
      ends = new Float64Array(2 * base).fill(-Infinity);
      for (let i = 0; i < rows.length; ++i) ends[base + i] = rows[i]!.interval.end;
      for (let i = base - 1; i > 0; --i) ends[i] = Math.max(ends[2 * i]!, ends[2 * i + 1]!);
    }
    const pending = [1];
    while (pending.length) {
      const node = pending.pop()!;
      if (overlap ? ends[node]! <= start : ends[node]! < end) continue;
      if (node < base) {
        pending.push(2 * node + 1, 2 * node);
        continue;
      }
      const row = rows[node - base]!;
      if (overlap ? row.interval.start >= end : row.interval.start > start) break;
      found.add(row.body);
    }
    return found;
  };
}
