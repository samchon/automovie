import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { HumanTrunkPose } from "../../compose/internal/HumanTrunkPose";

/*
 * A crouch's legs at a share of the descent (`crouch.plan`): the knee crouch's
 * leg geometry, which now lives in the trunk's one solver
 * (`HumanTrunkPose.kneeLegs`), behind the public `AutoMovieMotionHumanTrunk`.
 * This name forwards to it until the crouch law moves to the public owner.
 * Parameter scope: What the plan's legs are read from.
 * Returns: The posture at a share for each inclination.
 */
export function crouchLegs(scope: crouchLegs.IScope): crouchLegs.AtShare {
  return HumanTrunkPose.kneeLegs(scope);
}

/*
 * What a crouch's legs read and what they are.
 */
export namespace crouchLegs {
  /*
   * What a crouch plan reads its legs from.
   */
  export interface IScope extends HumanTrunkPose.IKneeScope {
    /*
     * The body's measure.
     */
    m: IAutoMovieMotionHumanBody["measure"];
  }

  /*
   * The raw geometry bound for one share, read at an inclination.
   */
  export type AtShare = HumanTrunkPose.KneeAtShare;
}
