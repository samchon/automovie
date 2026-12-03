import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

export type SupportHelperRead = (
  posture: IAutoMovieMotionHumanPosture,
  t: number,
) => IAutoMovieMotionHumanPosture;
