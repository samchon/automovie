import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";

/** Admit only display sources that bind no changing placement dependencies. */
export function composeHumanPersonIndependentDisplay(
  segment: IAutoMovieMotionHumanSegment,
): boolean {
  return (
    segment.anchors === undefined &&
    segment.stops.length === 0 &&
    segment.motion.holds.length === 0 &&
    segment.motion.inputs.length === 0 &&
    segment.motion.tracks.every(
      (track): boolean =>
        track.type !== "posture" ||
        ((track.follows?.length ?? 0) === 0 &&
          track.preparePlaced === undefined &&
          track.placed === undefined &&
          track.stop === undefined),
    )
  );
}
