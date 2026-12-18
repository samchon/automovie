import type {
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionInterval,
} from "@automovie/interface";

import type { IFracturePlacement } from "./IFracturePlacement";

/** The captured shard frame and its scope on the film clock. */
export interface IFractureCapture extends IFracturePlacement {
  readonly instant: Readonly<IAutoMovieMotionEntityPlan.IInstant>;
  readonly scope: IAutoMovieMotionInterval;
}
