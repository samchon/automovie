import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/** Writes one overlay over the posture built so far. */
export type OverlayWrite = (
  t: number,
  posture: IAutoMovieMotionHumanPosture,
) => IAutoMovieMotionHumanPosture;
