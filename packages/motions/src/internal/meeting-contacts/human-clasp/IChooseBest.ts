import type { IAutoMovieMotionHumanGrasp } from "@automovie/interface";

/**
 * The record of `IChooseBest`'s site.
 */
export type IChooseBest = {
  first: IAutoMovieMotionHumanGrasp.IReach;
  second: IAutoMovieMotionHumanGrasp.IReach;
  clear: number;
  cost: number;
};
