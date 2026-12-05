import type { IAutoMovieMotionHumanPreparedContact } from "@automovie/interface";

/**
 * A contact window less some spans of it, in time order.
 */
export function cutHumanContact(
  window: IAutoMovieMotionHumanPreparedContact,
  spans: readonly { start: number; end: number }[],
): IAutoMovieMotionHumanPreparedContact[] {
  const kept: IAutoMovieMotionHumanPreparedContact[] = [];
  let remainingStart: number = window.start;
  for (const { start, end } of spans) {
    if (end <= start || end <= remainingStart || start >= window.end) continue;
    if (start - remainingStart > CONTACT_SHARE_TOLERANCE)
      kept.push({ ...window, start: remainingStart, end: start });
    remainingStart = end;
  }
  if (remainingStart === window.start) return [window];
  if (window.end - remainingStart > CONTACT_SHARE_TOLERANCE)
    kept.push({ ...window, start: remainingStart });
  return kept;
}

/** Roundoff-sized remainders are not retained as separate contacts. */
const CONTACT_SHARE_TOLERANCE: number = 1e-9;
