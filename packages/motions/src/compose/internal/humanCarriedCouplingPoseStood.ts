import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCarriedCouplingPose,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { humanCarriedCouplingPoseStance } from "./humanCarriedCouplingPoseStance";

/*
 * A bearer's bones in its planted stance (`stance`), including at zero: every
 * trial is resolved by the same whole-body kinematics.
 * Parameter body: The bearer's body.
 * Parameter bent: The stance.
 * Returns: The resolved bones.
 */
export function humanCarriedCouplingPoseStood(
  body: IAutoMovieMotionHumanBody,
  bent: IAutoMovieMotionHumanCarriedCouplingPose.IStoodBent,
): Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> {
  return poseBones(body, resolveHumanPosture(body, humanCarriedCouplingPoseStance(body, bent)).pose);
}
