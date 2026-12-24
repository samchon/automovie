import type { ITimingRun } from "./ITimingRun";
import { weighRuns } from "./weighRuns";

/**
 * Divide a duration among stretches: each gets its least one, and what is left of the time
 * is shared in proportion to the durations that they take by themselves.
 *
 * A stretch that cannot take as much gets its greatest duration, and the others share
 * what is left. Where one takes any time, the lengths of the stretches count.
 *
 * @param lengths Change of the parameter in each stretch.
 * @param duration Seconds of all of them, not below the sum of the least ones.
 */
export function shareDuration(
  runs: readonly ITimingRun[],
  lengths: readonly number[],
  duration: number,
): number[] {
  const weights: readonly number[] = weighRuns(runs, lengths);
  const parts: number[] = runs.map(({ least }: ITimingRun): number => least);
  const open: Set<number> = new Set(runs.keys());
  while (open.size > 0) {
    const left: number = duration -
      parts.reduce((
      total: number,
      part: number,
    ): number => total + part, 0);
    let sum: number = 0;
    for (const run of open) sum += weights[run];
    const partOf = (run: number): number => runs[run].least +
      (Math.max(0, left) *
      weights[run]) / sum;
    const full: readonly number[] = [...open].filter((run: number): boolean => {
      const { most }: ITimingRun = runs[run];
      return most !== null && partOf(run) >= most;
    });
    if (full.length === 0) {
      for (const run of open) parts[run] = partOf(run);
      return parts;
    }
    for (const run of full) {
      parts[run] = runs[run].most ?? 0;
      open.delete(run);
    }
  }
  return parts;
}
