import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanGrasp,
} from "@automovie/interface";

/**
 * A grip resolved at a second.
 */
export interface IHumanGripOnHeld {
  /**
   * The arm's goal: the wrist, the hand's rotation, the contact on the part
   * and the contact's freedom.
   */
  goal: IAutoMovieHumanLimbGoal;
  /**
   * The affordance as a grasp target.
   */
  target: IAutoMovieMotionHumanGrasp.ITarget;
  /**
   * How wide the hand opens on the way, metres: the grasped width.
   */
  aperture: number;
}
