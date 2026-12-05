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
import { HumanHandShape } from "../hand-kinematics/presets/HumanHandShape";
import { prepareHumanCollidersPlaced } from "../collider-placement/prepareHumanCollidersPlaced";
import { preparePoseBones } from "./preparePoseBones";
import { prepareResolveHumanPosture } from "./prepareResolveHumanPosture";
import { frameBones as humanHandFrameBones } from "../hand-placement/human-hand/frameBones";
import { prepareFrame as humanHandPrepareFrame } from "../hand-placement/human-hand/prepareFrame";

/**
 * How far a hand laid at a world rotation reaches past one of its own surfaces
 * along a world direction: the highest point of the hand's and the fingers'
 * colliders along it, the hand in a shape, less the surface's own. A hand laid
 * with that surface on another body's collider keeps its own colliders clear of
 * it by laying the surface this far off along the direction. The shape is set
 * on the posture's own hand once, and each direction is read in that hand's
 * frame, which the laid hand turns to the rotation, so the reach depends on the
 * shape alone, not on where the arm holds the hand.
 * Parameter body: The body.
 * Parameter side: The hand.
 * Parameter surface: The hand surface laid on the place.
 * Parameter shape: The imposed hand shape. Omit it to observe the current finger
 * articulation.
 * Returns: From the posture whose hand is read (only its joints matter), the
 * reach for the world rotation the hand is laid at and a world direction,
 * metres.
 */
export function prepareHandReach(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  surface: IAutoMovieMotionHumanHand.Surface,
  shape?: IAutoMovieMotionHumanHand.Shape,
): (
  posture: IAutoMovieMotionHumanPosture,
) => (rotation: IAutoMovieQuaternion, direction: IAutoMovieVector3) => number {
  const requested: readonly AutoMovieHumanoidBone[] = [
    ...body.colliders.bones,
  ].filter(
    (bone: AutoMovieHumanoidBone): boolean => HAND[side][bone] === true,
  );
  const read: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    [...requested, ...humanHandFrameBones(body, side, surface)].filter(
      (
        value: AutoMovieHumanoidBone,
        at: number,
        list: readonly AutoMovieHumanoidBone[],
      ): boolean => list.indexOf(value) === at,
    ),
  );
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const shaped: IAutoMovieMotionHumanPosture["joints"] | undefined =
    shape === undefined ? undefined : HumanHandShape(side, shape);
  // The placement carries the span of each shape of the hand's colliders.
  const place: ReturnType<
    typeof prepareHumanCollidersPlaced<
      ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeSpan>[]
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
  );
  const frame: ReturnType<typeof humanHandPrepareFrame> =
    humanHandPrepareFrame(body, side, surface, shape);
  return (posture: IAutoMovieMotionHumanPosture) => {
    const bones: IAutoMovieResolvedBones = read(
      resolve(
        shaped === undefined
          ? posture
          : { ...posture, joints: { ...posture.joints, ...shaped } },
      ).pose,
    );
    const placed: ReturnType<typeof place> = place(bones);
    const point: IAutoMovieVector3 = frame(bones).point;
    const hand: IAutoMovieQuaternion = bones[HAND_BONE[side]]!.worldRotation;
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
  };
}

/**
 * A hand's wrist bone, by the side.
 */
const HAND_BONE: Readonly<Record<AutoMovieHumanSide, number>> = {
  left: AutoMovieEngineBoneIndex.leftHand,
  right: AutoMovieEngineBoneIndex.rightHand,
};

/**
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
