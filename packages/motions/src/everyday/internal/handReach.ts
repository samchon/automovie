import {
  AutoMovieEngineBoneIndex,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanHand } from "../../posture/internal/HumanHand";
import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { humanColliderBones } from "../../posture/internal/humanColliderBones";
import { HumanColliderPlacement } from "../../posture/internal/HumanColliderPlacement";
import { HumanHandShape } from "../../posture/internal/HumanHandShape";

/*
 * How far a hand laid at a world rotation reaches past one of its own surfaces
 * along a world direction: the highest point of the hand's and the fingers'
 * colliders along it, the hand in a shape, less the surface's own. A hand laid
 * with that surface on another body's collider keeps its own colliders clear of
 * it by laying the surface this far off along the direction. The shape is set
 * on the posture's own hand once, and each direction is read in that hand's
 * frame, which the laid hand turns to the rotation, so the reach depends on the
 * shape alone, not on where the arm holds the hand.
 * Parameter body: The body.
 * Parameter posture: The posture whose hand is read; only its joints matter.
 * Parameter side: The hand.
 * Parameter surface: The hand surface laid on the place.
 * Parameter shape: The imposed hand shape. Omit it to observe the current finger
 * articulation.
 * Returns: For the world rotation the hand is laid at and a world direction,
 * the reach along it, metres.
 */
export function prepareHandReach(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  side: AutoMovieHumanSide,
  surface: IAutoMovieMotionHumanHand.Surface,
  shape?: IAutoMovieMotionHumanHand.Shape,
): (rotation: IAutoMovieQuaternion, direction: IAutoMovieVector3) => number {
  const requested: readonly AutoMovieHumanoidBone[] = [
    ...humanColliderBones(body),
  ].filter(
    (bone: AutoMovieHumanoidBone): boolean =>
      bone === `${side}Hand` ||
      (bone.startsWith(side) && /(Thumb|Index|Middle|Ring|Little)/.test(bone)),
  );
  const bones: IAutoMovieResolvedBones = poseBones(
    body,
    resolveHumanPosture(
      body,
      shape === undefined
        ? posture
        : {
            ...posture,
            joints: { ...posture.joints, ...HumanHandShape(side, shape) },
          },
    ).pose,
    [...requested, ...HumanHand.frameBones(body, side, surface)].filter(
      (
        value: AutoMovieHumanoidBone,
        at: number,
        list: readonly AutoMovieHumanoidBone[],
      ): boolean => list.indexOf(value) === at,
    ),
  );
  const placed: ReturnType<typeof HumanColliderPlacement> =
    HumanColliderPlacement(body, bones).filter(
      (segment: ReturnType<typeof HumanColliderPlacement>[number]): boolean =>
        requested.includes(segment.bone),
    );
  const point: IAutoMovieVector3 = HumanHand.frame(
    body,
    bones,
    side,
    surface,
    shape,
  ).point;
  const hand: IAutoMovieQuaternion =
    bones[AutoMovieEngineBoneIndex[`${side}Hand`]]!.worldRotation;
  return (
    rotation: IAutoMovieQuaternion,
    direction: IAutoMovieVector3,
  ): number => {
    const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      hand,
      AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.inverse(rotation),
        direction,
      ),
    );
    let high: number = -Infinity;
    for (const segment of placed)
      for (const s of segment.shapes)
        high = Math.max(
          high,
          AutoMovieEnginePhysics.physicalShapeSpan(segment.pose, s, axis)[1],
        );
    return high - AutoMovieEngineVector3.dot(point, axis);
  };
}
