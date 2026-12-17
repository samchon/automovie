import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieMotionHumanJacobian } from "@automovie/interface";

import type {
  IHumanArmTrajectoryJacobiansMotion,
} from "./IHumanArmTrajectoryJacobiansMotion";

/**
 * A current segment twist in the convex subproblem's millimetres, borrowing
 * only its angular vector.
 */
export function humanArmJacobianTwistMotion(
  twist: IAutoMovieMotionHumanJacobian.ITwist,
): IHumanArmTrajectoryJacobiansMotion {
  return {
    origin: AutoMovieCoreVector3.scale(twist.linear, 1000),
    omega: twist.angular,
  };
}
