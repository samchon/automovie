import type { IAutoMovieMotionInterval } from "@automovie/interface";

/** Join times that overlap or touch, in rising order. */
export function joinTimes(
  times: readonly IAutoMovieMotionInterval[],
): readonly IAutoMovieMotionInterval[] {
  const joined: IAutoMovieMotionInterval[] = [];
  for (const one of [...times].sort((a, b) => a.start - b.start)) {
    const before: IAutoMovieMotionInterval | undefined = joined.at(-1);
    if (before && one.start <= before.end)
      joined[joined.length -
      1] = { start: before.start, end: Math.max(before.end, one.end) };
    else joined.push(one);
  }
  return joined;
}
