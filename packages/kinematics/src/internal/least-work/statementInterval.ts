import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

/**
 * Seconds in which a statement counts, or `null` when it does not happen.
 *
 * It ends at the first moment that calls it off. An end that never comes is the end of the
 * staging, which is moment 1.
 */
export function statementInterval(
  { from, to, cuts }: Pick<IAutoMovieResolvedStatement, "from" | "to" | "cuts">,
  { seconds }: Pick<IAutoMovieResolvedSchedule, "seconds">,
): IAutoMovieMotionInterval | null {
  const start: number = seconds[from] ?? Number.NaN;
  const ends: number[] = [
    seconds[to] ?? Number.NaN,
    seconds[1]!,
    ...Array.from(cuts, (cut: number): number => seconds[cut]!),
  ];
  const end: number = Math.min(
    ...ends.filter((second: number): boolean => !Number.isNaN(second)),
  );
  return start < end || (start === end && from === to) ? { start, end } : null;
}
