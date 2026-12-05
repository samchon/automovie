import type { IAutoMovieHumanLimbGoal } from "@automovie/interface";

/**
 * One arm's goal at an instant.
 */
export interface IMotionHumanArmBaseArm {
  /**
   * The goal.
   */
  goal: IAutoMovieHumanLimbGoal;

  /**
   * Whether the arm is on its hold.
   */
  holding: boolean;
}
