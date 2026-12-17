import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCorePhysics,
  AutoMovieCoreRigidTransform,
} from "@automovie/core";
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
 * A deferred closure may write only digits. Its wrist and palm are already
 * fixed, so a blocked palm never needs a finger solve.
 */
export function prepareHumanGripMaterial(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  colliders: readonly IAutoMovieCurlChainUntilContact.ICollider[],
  others: readonly IAutoMovieCurlChainUntilContact.ICollider[] = [],
): (
  wrist: IAutoMovieMotionHumanHand.IWrist,
  joints: IAutoMovieMotionHumanPosture["joints"] | (() => IAutoMovieMotionHumanPosture["joints"]),
) => boolean {
  const hand: AutoMovieHumanoidBone = `${side}Hand`;
  const rigid: number = AutoMovieCoreFilmTolerance.RIGID;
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
  const handAt = AutoMovieCoreRigidTransform.prepareParent(
    AutoMovieCoreRigidTransform.bone(
      read(neutral)[AutoMovieCoreBoneIndex[hand]]!,
    ),
  );
  function prepare({ bone, shapes }: (typeof segments)[number]) {
    const thumb: boolean = bone.startsWith(`${side}Thumb`);
    const index: boolean = bone.startsWith(`${side}Index`);
    return {
      thumb,
      index,
      guard: thumb || index ? HUMAN_GRIP_PAD : -rigid,
      obstacles: shapes.flatMap((shape) =>
        others.map(({ shape: solid, frame, clearance = 0 }) => ({
          distance: AutoMovieCorePhysics.preparePhysicalShapePairDistance(
            shape,
            solid,
          ),
          frame,
          clearance,
        })),
      ),
      pairs: shapes.flatMap((shape) =>
        colliders.map(({ shape: solid, frame }) => ({
          distance: AutoMovieCorePhysics.preparePhysicalShapePairDistance(
            shape,
            solid,
          ),
          frame,
        })),
      ),
    };
  }
  const palm = prepareHumanColliderPlacementPlace(
    segments.filter(({ bone }) => bone === hand),
    prepare,
  );
  const fingers = prepareHumanColliderPlacementPlace(
    segments.filter(({ bone }) => bone !== hand),
    prepare,
  );
  let readPalm: ReturnType<typeof preparePoseBones> | undefined;
  function clearPalm(bones: ReturnType<typeof read>): boolean {
    for (const { pose, prepared } of palm(bones)) {
      for (const { distance, frame, clearance } of prepared.obstacles)
        if (!(distance(pose, frame, clearance) >= clearance)) return false;
      for (const { distance, frame } of prepared.pairs)
        if (distance(pose, frame, prepared.guard) < -rigid) return false;
    }
    return true;
  }
  return (wrist, source) => {
    const { position, rotation } = handAt({
      position: wrist.point,
      rotation: wrist.rotation,
    });
    const root = {
      translation: position,
      rotation,
      scale: { x: 1, y: 1, z: 1 },
    };
    if (typeof source === "function") {
      readPalm ??= preparePoseBones(body, [hand]);
      if (!clearPalm(readPalm({ ...neutral, root }))) return false;
    }
    const joints = typeof source === "function" ? source() : source;
    const bones = read({
      ...neutral,
      root,
      joints: Object.entries(joints).map(
        ([bone, [flexion, abduction, twist]]) => ({
          bone: bone as AutoMovieHumanoidBone,
          flexion,
          abduction,
          twist,
        }),
      ),
    });
    if (typeof source !== "function" && !clearPalm(bones)) return false;
    const placed = fingers(bones);
    let thumb: boolean = false;
    let index: boolean = false;
    for (const { pose, prepared } of placed) {
      for (const { distance, frame, clearance } of prepared.obstacles)
        if (!(distance(pose, frame, clearance) >= clearance)) return false;
      for (const { distance, frame } of prepared.pairs) {
        const gap: number = distance(pose, frame, prepared.guard);
        if (gap < -rigid) return false;
        thumb ||= prepared.thumb && gap < HUMAN_GRIP_PAD;
        index ||= prepared.index && gap < HUMAN_GRIP_PAD;
      }
    }
    return thumb && index;
  };
}
