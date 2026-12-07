import type {
  IAutoMovieMotionHumanEvaluation,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/**
 * A traced plan's ending angles, lendable for one posture evaluation.
 */
export interface ITrajectoryArmGoalEndings extends IAutoMovieMotionHumanEvaluation.ILoan {
  read: (arm: number) => IAutoMovieMotionHumanPosture["joints"];
}
