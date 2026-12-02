import type { IAutoMovieMotionHumanPreparedContact } from "@automovie/interface";

/*
 * A contact window less some spans of it, in time order.
 */
export function cutHumanContact(
  window: IAutoMovieMotionHumanPreparedContact,
  spans: readonly { start: number; end: number }[],
): IAutoMovieMotionHumanPreparedContact[] {
  const kept: IAutoMovieMotionHumanPreparedContact[] = [];
  let from: number = window.start;
  for (const { start, end } of spans) {
    if (end <= from || start >= window.end) continue;
    if (start > from) kept.push({ ...window, start: from, end: start });
    from = end;
  }
  if (window.end > from) kept.push({ ...window, start: from });
  return kept;
}
