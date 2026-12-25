import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

/**
 * Seconds in which a statement counts, or `null` when it does not happen.
 *
 * It does not happen when its begin never comes, or when what calls it off comes no later than its
 * begin. It ends at the first moment that calls it off. An end that never comes is the end of the
 * staging, which is moment 1.
 *
 * One that is stated for a single moment has no length, and so has each in a staging that is one
 * still pose. Any other one without a length does not happen.
 */
export function statementInterval(
  { from, to, cuts }: Pick<IAutoMovieResolvedStatement, "from" | "to" | "cuts">,
  { seconds }: Pick<IAutoMovieResolvedSchedule, "seconds">,
): IAutoMovieMotionInterval | null {
  const start: number = seconds[from] ?? Number.NaN;
  const called: readonly number[] = Array.from(cuts, (cut) => seconds[cut]!);
  if (called.some((second) => second <= start)) return null;
  const end: number = Math.min(
    ...[seconds[to] ?? Number.NaN, seconds[1]!, ...called].filter((second) => !Number.isNaN(second)),
  );
  const isInstant: boolean = from === to || seconds[0] === seconds[1];
  return start < end || (start === end && isInstant) ? { start, end } : null;
}
