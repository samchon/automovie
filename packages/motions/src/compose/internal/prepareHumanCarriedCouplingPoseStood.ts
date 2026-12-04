import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCarriedCouplingPose,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";
import { prepareHumanCarriedCouplingPoseStance } from "./prepareHumanCarriedCouplingPoseStance";

/*
 * A bearer's bones in its planted stance (`stance`), including at zero: every
 * trial is resolved by the same whole-body kinematics.
 * Parameter body: The bearer's body.
 * Returns: The reader of the resolved bones of a stance.
 */
export function prepareHumanCarriedCouplingPoseStood(
  body: IAutoMovieMotionHumanBody,
): (
  bent: IAutoMovieMotionHumanCarriedCouplingPose.IStoodBent,
) => IAutoMovieResolvedBones {
  const stance: ReturnType<typeof prepareHumanCarriedCouplingPoseStance> =
    prepareHumanCarriedCouplingPoseStance(body);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const read: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
  return (
    bent: IAutoMovieMotionHumanCarriedCouplingPose.IStoodBent,
  ): IAutoMovieResolvedBones => read(resolve(stance(bent)).pose);
}
