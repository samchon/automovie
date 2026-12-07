import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { ISegment as IOperateLongInsertTrajectorySegment } from "../operate-long-insert-trajectory/ISegment";

/**
 * A segment with its length and, for a step, its walk and the posture the walk
 * ends on.
 */
export interface IPlanned {
  segment: IOperateLongInsertTrajectorySegment;
  length: number;
  walk?: IAutoMovieMotionHumanActionPlan;
  ended?: IAutoMovieMotionHumanPosture;
}
