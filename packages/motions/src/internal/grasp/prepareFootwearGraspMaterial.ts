import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEnginePhysics,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieCurlChainUntilContact,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

import { HUMAN_ARM_CLEARANCE_DIGITS } from "../arm-clearance/HUMAN_ARM_CLEARANCE_DIGITS";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareHumanColliderPlacementPlace } from "../collider-placement/prepareHumanColliderPlacementPlace";
import { HUMAN_GRIP_PAD } from "./HUMAN_GRIP_PAD";

/**
 * Read the signed material clearance and actual thumb and index contacts.
 *
 * The reader admits a closed hand only when no hand or digit collider enters
 * the material and both the thumb and the index lie within a pad of it.
 */
export function prepareFootwearGraspMaterial(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  colliders: readonly IAutoMovieCurlChainUntilContact.ICollider[],
): (
  wrist: IAutoMovieMotionHumanHand.IWrist,
  joints: IAutoMovieMotionHumanPosture["joints"],
) => boolean {
  const hand: AutoMovieHumanoidBone = `${side}Hand`;
  const rigid: number = AutoMovieEngineFilmTolerance.RIGID;
  const segments = body.colliders.segments.filter(
    ({ bone }) =>
      bone === hand ||
      (bone.startsWith(side) && HUMAN_ARM_CLEARANCE_DIGITS.test(bone)),
  );
  const read = preparePoseBones(
    body,
    segments.map(({ bone }) => bone as AutoMovieHumanoidBone),
  );
  const neutral: IAutoMoviePose = {
    skeleton: body.skeleton.id,
    root: null,
    joints: [],
  };
  const handAt = AutoMovieEngineRigidTransform.prepareParent(
    AutoMovieEngineRigidTransform.bone(
      read(neutral)[AutoMovieEngineBoneIndex[hand]]!,
    ),
  );
  const place = prepareHumanColliderPlacementPlace(
    segments,
    ({ bone, shapes }) => {
      const thumb: boolean = bone.startsWith(`${side}Thumb`);
      const index: boolean = bone.startsWith(`${side}Index`);
      return {
        thumb,
        index,
        guard: thumb || index ? HUMAN_GRIP_PAD : -rigid,
        pairs: shapes.flatMap((shape) =>
          colliders.map(({ shape: solid, frame }) => ({
            distance: AutoMovieEnginePhysics.preparePhysicalShapePairDistance(
              shape,
              solid,
            ),
            frame,
          })),
        ),
      };
    },
  );
  return (wrist, joints) => {
    const { position, rotation } = handAt({
      position: wrist.point,
      rotation: wrist.rotation,
    });
    const placed = place(
      read({
        ...neutral,
        root: { translation: position, rotation, scale: { x: 1, y: 1, z: 1 } },
        joints: Object.entries(joints).map(
          ([bone, [flexion, abduction, twist]]) => ({
            bone: bone as AutoMovieHumanoidBone,
            flexion,
            abduction,
            twist,
          }),
        ),
      }),
    );
    let thumb: boolean = false;
    let index: boolean = false;
    for (const { pose, prepared } of placed)
      for (const { distance, frame } of prepared.pairs) {
        const gap: number = distance(pose, frame, prepared.guard);
        if (gap < -rigid) return false;
        thumb ||= prepared.thumb && gap < HUMAN_GRIP_PAD;
        index ||= prepared.index && gap < HUMAN_GRIP_PAD;
      }
    return thumb && index;
  };
}
