import type { IAutoMovieMotionInterval, IAutoMovieResolvedPhase } from "@automovie/interface";

import { rateAllowance } from "./rateAllowance";

/**
 * Restrict successive allowance questions to the phases that overlap the
 * requested time. A point belongs only to the interior of a phase. Keep
 * the full walk when phases overlap or arrive in a different order.
 */
export function prepareRateAllowance(
  phases: readonly Pick<IAutoMovieResolvedPhase, "interval">[],
  time: number,
): (interval: IAutoMovieMotionInterval, limit: number, order: 1 | 2) => number {
  let ordered: boolean | undefined;
  return (interval, limit, order) => {
    if (time === 0 || limit === 0) return 0;
    ordered ??= phases.every(({ interval: { start, end } }, index) =>
      start <= end && (index === 0 || phases[index - 1]!.interval.end <= start));
    if (!ordered) return rateAllowance(phases, interval, limit, order, time);
    let first = 0;
    let after = phases.length;
    while (first < after) {
      const middle = Math.floor((first + after) / 2);
      if (phases[middle]!.interval.end <= interval.start) first = middle + 1;
      else after = middle;
    }
    return rateAllowance(phases, interval, limit, order, time, first);
  };
}
