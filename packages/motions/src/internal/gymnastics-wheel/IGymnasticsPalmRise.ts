import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/** The laid arm goal and the adjusted knuckle joint angles. */
export interface IGymnasticsPalmRise {
  /**
   * The arm goal, the hand turned about the knuckles.
   */
  goal: IAutoMovieHumanLimbGoal;

  /**
   * The fingers' proximal joints, extended by the rise so they stay flat.
   */
  joints: IAutoMovieMotionHumanPosture["joints"];
}
