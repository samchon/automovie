import type { IAutoMovieMotionHumanPosture, IAutoMovieVector3 } from "@automovie/interface";

/**
 * The time-varying query for this plan's canonical gauge.
 */
export type Query = [
  raw: IAutoMovieMotionHumanPosture,
  centre: IAutoMovieVector3,
  projection?: IAutoMovieMotionHumanPosture.Projection | undefined,
];
