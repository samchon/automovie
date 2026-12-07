import type { IAutoMovieMotionHumanSupport } from "@automovie/interface";

import type { IStep } from "./IStep";

/**
 * The record of `IPlanResult`'s site.
 */
export type IPlanResult = {
  stances: IAutoMovieMotionHumanSupport.IStance[];
  steps: IStep[];
};
