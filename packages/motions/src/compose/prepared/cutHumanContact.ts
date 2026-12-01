import type { IAutoMovieMotionHumanPreparedContact } from "@automovie/interface";

/*
 * A contact window less some spans of it, in time order.
 */
export function cutHumanContact(
  window: IAutoMovieMotionHumanPreparedContact,
  spans: readonly (readonly [number, number])[],
): IAutoMovieMotionHumanPreparedContact[] {
  const kept: IAutoMovieMotionHumanPreparedContact[] = [];
  let from: number = window.from;
  for (const [start, end] of spans) {
    if (end <= from || start >= window.to) continue;
    if (start > from) kept.push({ ...window, from, to: start });
    from = end;
  }
  if (window.to > from) kept.push({ ...window, from });
  return kept;
}
