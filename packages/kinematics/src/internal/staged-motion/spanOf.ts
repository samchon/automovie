import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedSchedule,
} from "@automovie/interface";

/**
 * The seconds between two moments, or `null` when nothing lies between them.
 *
 * What begins at a moment without a second never comes, and what began before the staging
 * counts from its begin. What ends at one lasts to the end
 * of the motion. It ends earlier when one of `cuts` comes first.
 *
 * @param last Second at which the motion ends. Absent, the end of the staging.
 */
export function spanOf(
  { seconds }: Pick<IAutoMovieResolvedSchedule, "seconds">,
  from: number,
  to: number,
  cuts: Iterable<number> = [],
  last: number = seconds[1]!,
): IAutoMovieMotionInterval | null {
  const start: number = Math.max(seconds[from]!, seconds[0]!);
  let end: number = seconds[to]! < last ? seconds[to]! : last;
  for (const moment of cuts) {
    const cut = seconds[moment]!;
    // A cut cancels an entry even when the entire staging is a still pose.
    if (cut <= start) return null;
    if (cut < end) end = cut;
  }
  return start < end || (start === end && seconds[0] === last)
    ? { start, end }
    : null;
}
