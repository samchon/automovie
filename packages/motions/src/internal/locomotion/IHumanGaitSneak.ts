import type { IAutoMovieMotionHumanWalkGait } from "@automovie/interface";

/**
 * The record of `ISNEAKItem`'s site.
 */
export type IHumanGaitSneak = {
  froude: number;
  step: number;
  drop: number;
  arms: IAutoMovieMotionHumanWalkGait["arms"];
};
