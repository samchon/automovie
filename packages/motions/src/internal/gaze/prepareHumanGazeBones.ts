import { AutoMovieEngineTransform } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTurnHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

import { turnHumanPosture } from "../../posture/internal/turnHumanPosture";

/**
 * Read actual gaze frames through the body's demand of the mode's names: the
 * posture's set joints and root by forward kinematics, its limb goals ignored
 * (the trunk, the head and the eyes depend on no limb goal).
 * Parameter body: The unchanged canonical body owning its genuine FK producer.
 * Parameter mode: The existing direction, cervical-rest or eye-solving name set.
 * Returns: Fresh demanded maps/frames, after every current joint receives
 * ordinary ordered admission, of the current raw authored posture, retaining
 * whole-body root rotation, with a current ordered authored override of its
 * joints where given.
 */
export function prepareHumanGazeBones(
  body: IAutoMovieMotionHumanBody,
  mode: Mode,
): (
  posture: IAutoMovieMotionHumanPosture,
  joints?: IAutoMovieMotionHumanPosture["joints"],
) => IAutoMovieResolvedBones {
  const read: IAutoMovieSkeletonPoseResolution.ITupleReader =
    body.poseResolution.prepareTuples(NAMES[mode]);
  const skeleton: string = body.skeleton.id;
  return (
    posture: IAutoMovieMotionHumanPosture,
    joints: IAutoMovieMotionHumanPosture["joints"] = posture.joints,
  ): IAutoMovieResolvedBones => {
    const turned: IAutoMovieMotionHumanTurnHumanPosture.ITurned =
      turnHumanPosture({ ...posture, limbs: {} });
    return read(joints)({
      skeleton,
      root: AutoMovieEngineTransform.of(turned.position, turned.rotation),
    });
  };
}

/**
 * Existing gaze observations; each set names only the actual returned frames.
 */
type Mode = "direction" | "head" | "eyes";

/**
 * Original eye-midpoint, cervical-rest and final-eye frame demands.
 */
const NAMES: Readonly<Record<Mode, readonly AutoMovieHumanoidBone[]>> = {
  direction: ["hips", "leftEye", "rightEye"],
  head: ["hips", "head"],
  eyes: ["head", "leftEye", "rightEye"],
};
