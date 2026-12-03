import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanFootHeadingPitch } from "../../posture/internal/IHumanFootHeadingPitch";

/*
 * The heel-rise pitch a stepping foot's rule reaches, for a trajectory of it.
 */

/*
 * A stepping foot on a posture.
 */
export interface ISteppingFootStep {
  goal: IAutoMovieHumanLimbGoal;
  placement: IAutoMovieMotionHumanFoot.IPlacement;
  direction: IHumanFootHeadingPitch;
  forefoot: IAutoMovieVector3;
}
