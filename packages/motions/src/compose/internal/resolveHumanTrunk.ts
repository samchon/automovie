import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

import { poseBones } from "../../posture/internal/poseBones";
import { authoredHumanTrunkPose } from "../../posture/internal/authoredHumanTrunkPose";
import { readHumanPoseResolution } from "../../posture/internal/readHumanPoseResolution";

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
 * Parameter posture: The posture; its limb goals are ignored.
 * Parameter joints: Joints to use instead of the posture's; the posture's when
 * absent.
 * Parameter resolution: Optional exact reader or lazy supplier borrowed only by
 * this synchronous evaluation.
 * Parameter requested: Bones whose transforms the caller reads; all bones when
 * absent. Every authored joint is still admitted.
 * Returns: Resolved bones, restricted to requested names when supplied;
 * trunk/head/eye/girdle frames are valid and limb goals remain ignored.
 */
export function resolveHumanTrunk(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  joints: IAutoMovieMotionHumanPosture["joints"] = posture.joints,
  resolution?: IAutoMoviePoseResolution.ISource,
  requested?: ReadonlySet<AutoMovieHumanoidBone>,
): Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> {
  return poseBones(
    body,
    authoredHumanTrunkPose(body, posture, joints),
    readHumanPoseResolution(resolution),
    requested,
  );
}
