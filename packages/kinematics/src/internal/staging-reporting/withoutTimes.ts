import type { IAutoMovieMotionInterval } from "@automovie/interface";

/** What is left of a time when others are taken out of it. An instant is left unless one of them holds it. */
export function withoutTimes(
  interval: IAutoMovieMotionInterval,
  taken: readonly IAutoMovieMotionInterval[],
): readonly IAutoMovieMotionInterval[] {
  const { start, end } = interval;
  if (start === end)
    return taken.some((one) => one.start <= start && start <= one.end) ? [] : [interval];
  const left: IAutoMovieMotionInterval[] = [];
  let from: number = start;
  for (const one of [...taken].sort((a, b) => a.start - b.start)) {
    if (one.start > from)
      left.push({ start: from, end: Math.min(one.start, end) });
    from = Math.max(from, one.end);
    if (from >= end || one.start >= end) return left;
  }
  return [...left, { start: from, end }];
}
