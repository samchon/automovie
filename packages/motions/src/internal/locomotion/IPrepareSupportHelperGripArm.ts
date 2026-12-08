import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/**
 * The gripping arm's goal in a posture and its writing.
 */
export interface IPrepareSupportHelperGripArm {
  goalOf: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieHumanLimbGoal | undefined;
  written: (
    posture: IAutoMovieMotionHumanPosture,
    goal: IAutoMovieHumanLimbGoal,
  ) => IAutoMovieMotionHumanPosture;
}
