import type { IAutoMovieVector3, IAutoMovieMotionHumanPosture, IAutoMovieHumanLimbGoal } from "@automovie/interface";

/**
 * The swing's writers.
 */
export interface ISwing {
  /**
   * Prepare the windup's grip point.
   * Parameter to: The chamber, world metres.
   * Returns: The point in world metres from the posture, the current grip
   * starting point, and the windup ratio.
   */
  prepareWindup(to: IAutoMovieVector3): (
    posture: IAutoMovieMotionHumanPosture,
    from: IAutoMovieVector3,
    ratio: number,
  ) => IAutoMovieVector3;

  /**
   * The ball arm's goal with its elbow placed for a bowl.
   * Parameter posture: The posture the goal is written into.
   * Parameter goal: The arm goal from the throw's track.
   * Returns: The goal.
   */
  elbow(
    posture: IAutoMovieMotionHumanPosture,
    goal: IAutoMovieHumanLimbGoal,
  ): IAutoMovieHumanLimbGoal;
}
