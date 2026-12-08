import type {
  AutoMovieHumanLimb,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanCarryHumanPosture,
  IAutoMovieQuaternion,
} from "@automovie/interface";

/**
 * A limb's goal as the frame carries it.
 */
export interface IGoal {
  limb: AutoMovieHumanLimb;
  carry: (
    frame: IAutoMovieMotionHumanCarryHumanPosture.IFrame,
    turn: IAutoMovieQuaternion,
  ) => IAutoMovieHumanLimbGoal;
}
