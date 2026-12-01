import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCarriedCouplingPose,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { prepareHumanCarriedCouplingPoseStance } from "./humanCarriedCouplingPoseStance";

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
  return (
    bent: IAutoMovieMotionHumanCarriedCouplingPose.IStoodBent,
  ): IAutoMovieResolvedBones =>
    poseBones(body, resolveHumanPosture(body, stance(bent)).pose);
}
