import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { IActiveSet } from "./IActiveSet";

/**
 * List what holds at each second at which something begins or ends, and between these, in
 * order of time and without a gap.
 *
 * At a second also those hold that end or begin there.
 *
 * @param intervals When each statement counts, `null` for one that is left out.
 * @param late Statements that ask for nothing at the second at which they begin.
 */
export function activeSets(
  intervals: readonly (IAutoMovieMotionInterval | null)[],
  late: ReadonlySet<number>,
): readonly IActiveSet[] {
  const bounds: readonly number[] = Array.from(new Set<number>(intervals.flatMap((
    one,
  ): readonly number[] => (one === null ? [] : [one.start, one.end]))))
    .sort((a: number, b: number): number => a - b);
  return bounds.flatMap((bound: number, index: number): readonly IActiveSet[] =>
    (index + 1 < bounds.length ? [within(bound, bound), within(bound, bounds[index + 1]!)] : [within(bound, bound)]));

  /** What holds in the whole of a span. */
  function within(start: number, end: number): IActiveSet {
    return {
      start,
      end,
      statements: Int32Array.from(
        Array.from(intervals.keys()).filter((one: number): boolean => {
          const interval: IAutoMovieMotionInterval | null = intervals[one]!;
          if (interval === null || interval.start > start || interval.end < end)
            return false;
          return late.has(one) === false || interval.start < end;
        }),
      ),
    };
  }
}
