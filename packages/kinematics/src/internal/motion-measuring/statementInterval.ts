import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

/**
 * The seconds of a statement, or `null` for one that does not happen.
 *
 * It does not when its begin never comes, or when what calls it off comes no later than its
 * begin. One whose end never comes lasts to the end of the motion.
 *
 * @param seconds The second of each moment, not a number for one that never comes.
 * @param last The end of the motion.
 */
export function statementInterval(
  { from, to, cuts }: Pick<IAutoMovieResolvedStatement, "from" | "to" | "cuts">,
  seconds: Float64Array,
  last: number,
): IAutoMovieMotionInterval | null {
  if (from < 0) return null;
  const start: number = seconds[from]!;
  if (Number.isNaN(start)) return null;
  const stated: number = to < 0 ? last : seconds[to]!;
  const called: readonly number[] = Array.from(cuts, (cut) => seconds[cut]!).filter(
    (one) => !Number.isNaN(one),
  );
  if (called.some((one) => one <= start)) return null;
  return {
    start,
    end: Math.min(Number.isNaN(stated) ? last : stated, ...called),
  };
}
