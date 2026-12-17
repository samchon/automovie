import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

export type PrepareWalkPostureRead = (
  t: number,
  film?: number,
) => IAutoMovieMotionHumanPosture;
