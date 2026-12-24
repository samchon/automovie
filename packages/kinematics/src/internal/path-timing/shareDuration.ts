import type { ITimingRun } from "./ITimingRun";

/**
 * Divide a duration among stretches in proportion to their least ones.
 *
 * A stretch that cannot take as much gets its greatest duration, and the others share
 * what is left. Without any least duration the lengths of the stretches count.
 *
 * @param lengths Change of the parameter in each stretch.
 */
export function shareDuration(
  runs: readonly ITimingRun[],
  lengths: readonly number[],
  duration: number,
): readonly number[] {
  const weights: readonly number[] = runs.some(({ least }: ITimingRun): boolean => least > 0)
    ? runs.map(({ least }: ITimingRun): number => least)
    : lengths;
  const parts: number[] = new Array<number>(runs.length).fill(0);
  const open: Set<number> = new Set(runs.keys());
  let left: number = duration;
  for (;;) {
    let sum: number = 0;
    for (const run of open) sum += weights[run];
    const full: number[] = [...open].filter((run: number): boolean => {
      const { most }: ITimingRun = runs[run];
      return most !== null && (left * weights[run]) / sum >= most;
    });
    if (full.length === 0) {
      for (const run of open) parts[run] = Math.max(runs[run].least, (left * weights[run]) / sum);
      return parts;
    }
    for (const run of full) {
      parts[run] = runs[run].most ?? 0;
      open.delete(run);
    }
    left = duration - parts.reduce((total: number, part: number, run: number): number => total + (open.has(run) ? 0 : part), 0);
  }
}
