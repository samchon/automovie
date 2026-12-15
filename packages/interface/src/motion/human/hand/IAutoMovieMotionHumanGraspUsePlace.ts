import type { IAutoMovieMotionHumanGraspUseAhead } from "./IAutoMovieMotionHumanGraspUseAhead";
import type { IAutoMovieMotionHumanGraspUseMouth } from "./IAutoMovieMotionHumanGraspUseMouth";
import type { IAutoMovieMotionHumanGraspUseRegion } from "./IAutoMovieMotionHumanGraspUseRegion";

/** Where a tool is used, which is where the grasp must also hold. */
export type IAutoMovieMotionHumanGraspUsePlace =
  | IAutoMovieMotionHumanGraspUseAhead
  | IAutoMovieMotionHumanGraspUseMouth
  | IAutoMovieMotionHumanGraspUseRegion;
