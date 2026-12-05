import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmCarry,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { IFitClearArmPoseReach } from "./IFitClearArmPoseReach";

/**
 * What a clear pose is fitted to.
 */
export interface IFitClearArmPoseProps {
  /**
   * The body.
   */
  body: IAutoMovieMotionHumanBody;

  /**
   * The posture to judge, whose limbs write each traced arm's goal: its
   * working point, its face and its limits.
   */
  posture: IAutoMovieMotionHumanPosture;

  /**
   * The arm.
   */
  side: AutoMovieHumanSide;

  /**
   * The other arm on the same implement, laid in the same trajectory; none when
   * absent.
   */
  second?: AutoMovieHumanSide;

  /**
   * The segments of each hand that close on the shared implement, excused
   * from each other; none when absent.
   */
  grasp?: IAutoMovieMotionHumanArmCarry.ICarry["grasp"];

  /**
   * The action's reach to the hold; a hold from the first instant, seeded
   * from the posture's own limb fit, when absent.
   */
  reach?: IFitClearArmPoseReach;
}
