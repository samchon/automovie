import type {
  AutoMovieHumanoidBone,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { authoredHumanTrunkPose } from "../../posture/internal/authoredHumanTrunkPose";
import { poseBones } from "../../posture/internal/poseBones";
import { readHumanPoseResolution } from "../../posture/internal/readHumanPoseResolution";
import type { IHumanTrunkBonesInput } from "./IHumanTrunkBonesInput";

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
 *
 * Returns: The requested bones' world frames, in the order of `bones`.
 */
export function solveHumanTrunkBones(
  input: IHumanTrunkBonesInput,
): readonly IAutoMovieResolvedBone[] {
  const resolved: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
    poseBones(
      input.body,
      authoredHumanTrunkPose(input.body, input.posture, input.posture.joints),
      readHumanPoseResolution(),
      new Set(input.bones),
    );
  return input.bones.map(
    (bone: AutoMovieHumanoidBone): IAutoMovieResolvedBone =>
      resolved.get(bone)!,
  );
}
