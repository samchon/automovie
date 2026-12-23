import type { IAutoMovieMotionHumanGraspUseAhead } from "./IAutoMovieMotionHumanGraspUseAhead";
import type { IAutoMovieMotionHumanGraspUseMouth } from "./IAutoMovieMotionHumanGraspUseMouth";
import type { IAutoMovieMotionHumanGraspUseRegion } from "./IAutoMovieMotionHumanGraspUseRegion";

/**
 * Where a tool is used, which is where the grasp must also hold.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export type IAutoMovieMotionHumanGraspUsePlace =
  | IAutoMovieMotionHumanGraspUseAhead
  | IAutoMovieMotionHumanGraspUseMouth
  | IAutoMovieMotionHumanGraspUseRegion;
