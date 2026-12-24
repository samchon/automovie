import type { ITimingRun } from "./ITimingRun";

/** What each stretch counts when a time is divided: the seconds it takes by itself, or its length where one has none. */
export function weighRuns(
  runs: readonly ITimingRun[],
  lengths: readonly number[],
): readonly number[] {
  return runs.every(({ free }: ITimingRun): boolean => free > 0)
    ? runs.map(({ free }: ITimingRun): number => free)
    : lengths;
}
