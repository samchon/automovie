import type { IAutoMovieMotionFrameTargetPlace } from "@automovie/interface";

/*
 * The places of `IAutoMovieMotionFrameTargetPlace` that lie on the
 * performer's own body, read on its posture so far.
 */
export const HUMAN_REACH_BODY_PLACES: ReadonlySet<IAutoMovieMotionFrameTargetPlace["name"]> =
  new Set<IAutoMovieMotionFrameTargetPlace["name"]>([
    "clasp",
    "behindHead",
    "chinOnFists",
    "aboveKnee",
  ]);
