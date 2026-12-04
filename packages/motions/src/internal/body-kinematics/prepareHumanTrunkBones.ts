import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type { IHumanPoseBones } from "../../internal/body-kinematics/IHumanPoseBones";
import { prepareAuthoredHumanTrunkPose } from "../trunk-pose/prepareAuthoredHumanTrunkPose";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import type { IHumanTrunkBonesInput } from "../trunk-pose/IHumanTrunkBonesInput";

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
 * Returns: The requested bones' world frames on a posture, in the order of
 * `bones`.
 */
export function prepareHumanTrunkBones(
  input: Omit<IHumanTrunkBonesInput, "posture">,
): (
  posture: IAutoMovieMotionHumanPosture,
) => readonly IAutoMovieResolvedBone[] {
  const { body }: Omit<IHumanTrunkBonesInput, "posture"> = input;
  const frames: IHumanPoseBones = preparePoseBones(
    body,
    input.bones.filter(
      (
        value: AutoMovieHumanoidBone,
        at: number,
        list: readonly AutoMovieHumanoidBone[],
      ): boolean => list.indexOf(value) === at,
    ),
  );
  const authored: ReturnType<typeof prepareAuthoredHumanTrunkPose> =
    prepareAuthoredHumanTrunkPose(body);
  const indices: readonly number[] = input.bones.map(
    (bone: AutoMovieHumanoidBone): number => AutoMovieEngineBoneIndex[bone],
  );
  return (
    posture: IAutoMovieMotionHumanPosture,
  ): readonly IAutoMovieResolvedBone[] => {
    const resolved: IAutoMovieResolvedBones = frames(
      authored(posture, posture.joints),
    );
    return indices.map(
      (index: number): IAutoMovieResolvedBone => resolved[index]!,
    );
  };
}
