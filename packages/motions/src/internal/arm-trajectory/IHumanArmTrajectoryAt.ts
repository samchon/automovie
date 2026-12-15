import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

/**
 * The posture so far at an instant and its pose without the group's arms.
 */
export interface IHumanArmTrajectoryAt {
  /** Goals already sampled with the posture, before family selection. */
  goals: readonly IAutoMovieHumanLimbGoal[];

  /**
   * The posture so far.
   */
  posture: IAutoMovieMotionHumanPosture;

  /**
   * Its pose with the group's arms left out.
   */
  pose: IAutoMoviePose;
}
