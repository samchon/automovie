import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type { IHumanPoseBones } from "../../internal/body-kinematics/IHumanPoseBones";
import { prepareAuthoredHumanTrunkPose } from "../../posture/internal/prepareAuthoredHumanTrunkPose";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";

/*
 * The trunk and head of a posture placed in the world without solving its
 * limbs: forward kinematics of the root and the directly set joints only.
 *
 * The pelvis, spine, chest, neck, head, eyes, shoulder girdles and the regions
 * they carry (the face, the chest, the back, the hips' pockets) depend only on
 * the root and the joints a posture sets, never on its limb goals, because
 * inverse kinematics moves the limbs alone. So a gaze, a self-touch or a hand
 * rest can read where the face or the hip is from the posture directly, at the
 * cost of one forward-kinematics pass and none of the limb fits. Other limb
 * frames stand at authored or clinical-zero angles, rather than fitted goals. A
 * limb root's position (a shoulder joint) is valid when every ancestor is
 * goal-independent; its own articulation remains raw.
 */

/*
 * World bones of a posture's trunk and head.
 * Parameter body: The body with topology indexed from its same, unchanged
 * skeleton.
 * Parameter requested: Bones whose transforms the caller reads; all bones when
 * absent. Every authored joint is still admitted.
 * Returns: A posture's resolved bones, with other joints in place of its own
 * where they are given, restricted to requested names when supplied;
 * trunk/head/eye/girdle frames are valid and limb goals are ignored.
 */
export function prepareResolveHumanTrunk(
  body: IAutoMovieMotionHumanBody,
  requested?: readonly AutoMovieHumanoidBone[],
): (
  posture: IAutoMovieMotionHumanPosture,
  joints?: IAutoMovieMotionHumanPosture["joints"],
) => IAutoMovieResolvedBones {
  const frames: IHumanPoseBones =
    requested === undefined
      ? (pose: IAutoMoviePose): IAutoMovieResolvedBones =>
          body.poseResolution.resolveMap(pose)
      : preparePoseBones(body, requested);
  const authored: ReturnType<typeof prepareAuthoredHumanTrunkPose> =
    prepareAuthoredHumanTrunkPose(body);
  return (
    posture: IAutoMovieMotionHumanPosture,
    joints: IAutoMovieMotionHumanPosture["joints"] = posture.joints,
  ): IAutoMovieResolvedBones =>
    frames(authored(posture, joints));
}
