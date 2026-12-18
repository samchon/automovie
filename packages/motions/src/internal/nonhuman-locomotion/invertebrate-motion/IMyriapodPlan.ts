import type { IAutoMovieCoreMotionChainAlong } from "@automovie/core";
import type { IAutoMovieMotionCycle } from "@automovie/interface";

/** The body and stride readers of a fully admitted movement. */
export interface IMyriapodPlan {
  body: IAutoMovieCoreMotionChainAlong.ILaid;
  stride: IAutoMovieMotionCycle.IPlanned;
}
