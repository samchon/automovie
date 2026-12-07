import type { IAutoMovieMotionHumanWalkGait } from "@automovie/interface";

/**
 * The record of `IMARCHItem`'s site.
 */
export type IHumanGaitMarch = {
  cadence: number;
  step: number;
  arms: IAutoMovieMotionHumanWalkGait["arms"];
  unevenness: number;
};
