import type {
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

/**
 * Whether a seat bears a performer at a film second: the action active then
 * holds a seat window open at its share of that second.
 * Parameter segments: The performer's placed actions.
 * Returns: The reader of whether a seat bears the performer.
 */
export function prepareSeated(
  segments: readonly IAutoMovieMotionHumanSegment[],
): (t: number) => boolean {
  return (t: number): boolean => {
    const active: IAutoMovieMotionHumanSegment | undefined =
      segments.find(
        (s: IAutoMovieMotionHumanSegment): boolean =>
          s.entryTime <= t && t < s.end,
      ) ?? segments[segments.length - 1];
    if (active === undefined) return false;
    const duration: number = active.motion.end;
    const end: number = active.offset + duration;
    const placed: number = Math.min(end, Math.max(active.offset, t));
    // Compare on the film clock so a rounded share at the edge cannot lose a
    // contact that starts at that film second; a contact that runs to the
    // action's end holds its last second.
    return active.motion.contacts.some(
      (w: IAutoMovieMotionHumanContactWindow): boolean =>
        w.kind === "seat" &&
        active.offset + w.start * duration <= placed &&
        (placed < active.offset + w.end * duration ||
          active.offset + w.end * duration >= end),
    );
  };
}
