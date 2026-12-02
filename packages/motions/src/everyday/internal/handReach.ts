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
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanHand } from "../../posture/internal/HumanHand";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { prepareHumanCollidersPlaced } from "../../posture/internal/prepareHumanCollidersPlaced";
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
    ...body.colliders.bones,
  ].filter(
    (bone: AutoMovieHumanoidBone): boolean => HAND[side][bone] === true,
  );
  const bones: IAutoMovieResolvedBones = preparePoseBones(
    body,
    [...requested, ...HumanHand.frameBones(body, side, surface)].filter(
      (
        value: AutoMovieHumanoidBone,
        at: number,
        list: readonly AutoMovieHumanoidBone[],
      ): boolean => list.indexOf(value) === at,
    ),
  )(
    prepareResolveHumanPosture(body)(
      shape === undefined
        ? posture
        : {
            ...posture,
            joints: { ...posture.joints, ...HumanHandShape(side, shape) },
          },
    ).pose,
  );
  // The placement carries the span of each shape of the hand's colliders.
  const placed: ReturnType<
    ReturnType<
      typeof prepareHumanCollidersPlaced<
        ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeSpan>[]
      >
    >
  > = prepareHumanCollidersPlaced(
    body,
    requested,
    (
      segment: IAutoMovieMotionHumanColliders.ISegment,
    ): ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeSpan>[] =>
      segment.shapes.map(
        (s: IAutoMoviePhysicalShape): ReturnType<
          typeof AutoMovieEnginePhysics.preparePhysicalShapeSpan
        > => AutoMovieEnginePhysics.preparePhysicalShapeSpan(s),
      ),
  )(bones);
  const point: IAutoMovieVector3 = HumanHand.prepareFrame(
    body,
    side,
    surface,
    shape,
  )(bones).point;
  const hand: IAutoMovieQuaternion =
    bones[HAND_BONE[side]]!.worldRotation;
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
      for (const span of segment.prepared)
        high = Math.max(high, span(segment.pose, axis)[1]);
    return high - AutoMovieEngineVector3.dot(point, axis);
  };
}

/*
 * A hand's wrist bone, by the side.
 */
const HAND_BONE: Readonly<Record<AutoMovieHumanSide, number>> = {
  left: AutoMovieEngineBoneIndex.leftHand,
  right: AutoMovieEngineBoneIndex.rightHand,
};

/*
 * The bones of a hand: the wrist and the fifteen bones of the digits, by the
 * side.
 */
const HAND: Readonly<
  Record<
    AutoMovieHumanSide,
    Readonly<Partial<Record<AutoMovieHumanoidBone, true>>>
  >
> = {
  left: {
    leftHand: true,
    leftThumbMetacarpal: true,
    leftThumbProximal: true,
    leftThumbDistal: true,
    leftIndexProximal: true,
    leftIndexIntermediate: true,
    leftIndexDistal: true,
    leftMiddleProximal: true,
    leftMiddleIntermediate: true,
    leftMiddleDistal: true,
    leftRingProximal: true,
    leftRingIntermediate: true,
    leftRingDistal: true,
    leftLittleProximal: true,
    leftLittleIntermediate: true,
    leftLittleDistal: true,
  },
  right: {
    rightHand: true,
    rightThumbMetacarpal: true,
    rightThumbProximal: true,
    rightThumbDistal: true,
    rightIndexProximal: true,
    rightIndexIntermediate: true,
    rightIndexDistal: true,
    rightMiddleProximal: true,
    rightMiddleIntermediate: true,
    rightMiddleDistal: true,
    rightRingProximal: true,
    rightRingIntermediate: true,
    rightRingDistal: true,
    rightLittleProximal: true,
    rightLittleIntermediate: true,
    rightLittleDistal: true,
  },
};
