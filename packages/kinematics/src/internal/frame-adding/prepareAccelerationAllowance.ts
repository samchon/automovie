import type { IAutoMovieMotionInterval } from "@automovie/interface";

import { rateAllowance } from "../least-work/rateAllowance";
import type { ITimed } from "../leg-solving/ITimed";

/**
 * Upper bound the allowance for every subdivision of a checked stretch.
 *
 * Within a phase a shorter cubic still uses the length of that phase.
 * Where phases overlap the longest wins. Across a boundary the current
 * stretch may have less allowance than its future pieces. Without phase
 * coverage a piece can be arbitrarily short, so no finite bound follows.
 */
export function prepareAccelerationAllowance(
  phases: ITimed["schedule"]["phases"],
  maximum: number,
  time: number,
): (start: number, end: number) => number {
  if (time === 0 || maximum === 0) return () => 0;
  const intervals = phases.map(({ interval }) => interval).filter(({ start, end }) => start < end);
  const ordered: boolean = intervals.every((one, i) => i === 0 || intervals[i - 1]!.end <= one.start);
  const allowance = (interval: IAutoMovieMotionInterval): number =>
    rateAllowance([], interval, maximum, 2, time);
  // Checked stretches arrive in time order. A long phase is visited once
  // per intersecting stretch and a row of short phases is scanned once.
  let first: number = 0;
  return (start, end) => {
    let most: number = 0;
    if (ordered) {
      while (first < intervals.length && intervals[first]!.end <= start) ++first;
      for (let i = first; start < end; ++i) {
        const interval = intervals[i];
        if (!interval || interval.start > start) return Infinity;
        most = Math.max(most, allowance(interval));
        start = interval.end;
      }
      return most;
    }
    const active = phases.filter(({ interval }) => interval.start < end && start < interval.end);
    const cuts = [...new Set(active.flatMap(({ interval }) => [interval.start, interval.end])
      .filter((at) => start < at && at < end)), end].sort((a, b) => a - b);
    for (const to of cuts) {
      if (!active.some(({ interval }) => interval.start <= start && to <= interval.end)) return Infinity;
      most = Math.max(most, rateAllowance(active, { start, end: to }, maximum, 2, time));
      start = to;
    }
    return most;
  };
}
