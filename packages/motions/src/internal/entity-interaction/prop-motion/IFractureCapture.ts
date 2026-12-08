import type {
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionInterval,
} from "@automovie/interface";

import type { AutoMovieMotionProp } from "../../../entity/AutoMovieMotionProp";

/** The captured shard frame and its scope on the film clock. */
export interface IFractureCapture extends AutoMovieMotionProp.IFracturePlacement {
  readonly instant: Readonly<IAutoMovieMotionEntityPlan.IInstant>;
  readonly scope: IAutoMovieMotionInterval;
}
