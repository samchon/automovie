import type { IAutoMovieMotionHumanBodyFitTypes } from "@automovie/interface";

import type { IKnee } from "./IKnee";

/**
 * The targets of a stance's knee, feet and hands, the first of each.
 */
export interface ITripod {
  knee?: IKnee;
  leftFoot?: IAutoMovieMotionHumanBodyFitTypes.ITarget;
  rightFoot?: IAutoMovieMotionHumanBodyFitTypes.ITarget;
  leftHand?: IAutoMovieMotionHumanBodyFitTypes.ITarget;
  rightHand?: IAutoMovieMotionHumanBodyFitTypes.ITarget;
}
