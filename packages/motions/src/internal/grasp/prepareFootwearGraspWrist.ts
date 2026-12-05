import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEnginePhysics,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieCurlChainUntilContact,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_ARM_CLEARANCE_DIGITS } from "../arm-clearance/HUMAN_ARM_CLEARANCE_DIGITS";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareHumanColliderPlacementPlace } from "../collider-placement/prepareHumanColliderPlacementPlace";
import { prepareCloseHumanGrip } from "../grasp-target/prepareCloseHumanGrip";
import { HUMAN_GRIP_PAD } from "./HUMAN_GRIP_PAD";

/** Clear the heel counter with the actual palm before closing its fixed pinch. */
export function prepareFootwearGraspWrist(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  target: IAutoMovieMotionHumanGrasp.ITarget,
): (wrist: IAutoMovieMotionHumanHand.IWrist) => IAutoMovieMotionHumanHand.IWrist {
  const hand: AutoMovieHumanoidBone = `${side}Hand`;
  const palm = body.colliders.segments.find(({ bone }) => bone === hand);
  if (palm === undefined) return (wrist) => wrist;
  const outward = AutoMovieEngineVector3.scale(target.approach, -1);
  const palmSocket: IAutoMovieRigidTransform = {
    position: palm.offset,
    rotation: palm.rotation,
  };
  const rigid = AutoMovieEngineFilmTolerance.RIGID;
  const palms = palm.shapes.map((shape) => {
    const span = AutoMovieEnginePhysics.preparePhysicalShapeSpan(shape);
    return {
      inner: (pose: IAutoMovieRigidTransform): number => span(pose, outward)[0],
      solids: target.colliders.map(({ shape: solid, frame }) => ({
        distance: AutoMovieEnginePhysics.preparePhysicalShapePairDistance(
          shape,
          solid,
        ),
        frame,
        outer: (): number =>
          AutoMovieEnginePhysics.preparePhysicalShapeSpan(solid)(frame, outward)[1],
      })),
    };
  });
  return (wrist) => {
    const palmFrame = AutoMovieEngineRigidTransform.prepareCompose({
      position: wrist.point,
      rotation: wrist.rotation,
    })(palmSocket);
    let clear: number = 0;
    for (const { inner, solids } of palms) {
      let minimum: number | undefined;
      for (const { distance, frame, outer } of solids)
        if (distance(palmFrame, frame, -rigid) < -rigid) {
          minimum ??= inner(palmFrame);
          clear = Math.max(clear, outer() - minimum);
        }
    }
    if (clear === 0) return wrist;

    const shifted: IAutoMovieMotionHumanHand.IWrist = {
      point: AutoMovieEngineVector3.addScaled(wrist.point, outward, clear),
      rotation: wrist.rotation,
    };
    if (admits(shifted)) return shifted;
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "hand",
      value: 1000 * clear,
      reason: "the hand cannot pinch the heel counter without entering its material",
      fix: "use a body whose thumb and index can reach the heel counter from outside the wall",
    });
  };

  function admits(wrist: IAutoMovieMotionHumanHand.IWrist): boolean {
    const { joints, gaps } = prepareCloseHumanGrip(body, side, target.grip)(
      wrist,
      target.colliders,
    );
    if (
      Math.abs(gaps.Thumb ?? Infinity) > HUMAN_GRIP_PAD ||
      Math.abs(gaps.Index ?? Infinity) > HUMAN_GRIP_PAD
    )
      return false;
    return prepareFootwearGraspMaterial(body, side, target.colliders)(
      wrist,
      joints,
    );
  }
}

/** Read the signed material clearance and actual thumb and index contacts. */
export function prepareFootwearGraspMaterial(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  colliders: readonly IAutoMovieCurlChainUntilContact.ICollider[],
): (
  wrist: IAutoMovieMotionHumanHand.IWrist,
  joints: IAutoMovieMotionHumanPosture["joints"],
) => boolean {
  const hand: AutoMovieHumanoidBone = `${side}Hand`;
  const rigid = AutoMovieEngineFilmTolerance.RIGID;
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
