import {
  AutoMovieEngineBoneIndex,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRomTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieCurlChainUntilContact,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanGripChain } from "../grasp/prepareHumanGripChain";
import { HUMAN_DIGIT_NAMES } from "./HUMAN_DIGIT_NAMES";
import { HUMAN_HAND_OWN_BONES } from "./HUMAN_HAND_OWN_BONES";
import type { IHumanBall } from "../ball-play/IHumanBall";
import { prepareHumanShapeFramingSphere } from "../pose-clearance/prepareHumanShapeFramingSphere";
import { prepareReadHumanDigitPhalanges } from "./prepareReadHumanDigitPhalanges";

/**
 * Prepare the digit/body penetration predicate for a stance whose two
 * complete arms rotate rigidly about their shoulders. Digit capsule endpoints
 * and each hull stay in their original frames. Only the relative transform
 * between a hand and another shoulder or a static collider changes. A
 * numerically ambiguous contact asks its caller for the original world-space
 * predicate.
 */
export function prepareHumanDigitHanging(
  body: IAutoMovieMotionHumanBody,
  left: readonly AutoMovieHumanoidBone[],
  right: readonly AutoMovieHumanoidBone[],
): (
  bones: IAutoMovieResolvedBones,
  placed: readonly IAutoMovieMotionHumanColliders.IPlaced[],
) =>
  | ((
      shoulders: IAutoMovieResolvedBones,
    ) => boolean | undefined)
  | undefined {
  const arms: (HangingArm | undefined)[] = [
    prepareHand(body, "left", left, right, left),
    prepareHand(body, "right", left, right, right),
  ];
  return (
    bones: IAutoMovieResolvedBones,
    placed: readonly IAutoMovieMotionHumanColliders.IPlaced[],
  ) => {
    const [first, second] = arms;
    if (first === undefined) return undefined;
    const hanging: IHangingHand = first(bones, placed);
    if (second === undefined) return undefined;
    const hands: IHangingHand[] = [hanging, second(bones, placed)];
    return (shoulders: IAutoMovieResolvedBones): boolean | undefined => {
      for (const hand of hands) {
        const before: IAutoMovieVector3 = hand.origin;
        const after: IAutoMovieVector3 | undefined =
          shoulders[hand.shoulder]?.worldPosition;
        if (
          after === undefined ||
          !Object.is(before.x, after.x) ||
          !Object.is(before.y, after.y) ||
          !Object.is(before.z, after.z)
        )
          return undefined;
      }
      const turns: IAutoMovieQuaternion[] = hands.map(
        (hand: IHangingHand): IAutoMovieQuaternion =>
          AutoMovieEngineQuaternion.multiply(
            shoulders[hand.shoulder]!.worldRotation,
            hand.inverse,
          ),
      );
      const forward = hands.map((hand: IHangingHand, index: number) =>
        prepareAbout(hand.origin, turns[index]!),
      );
      for (const [index, hand] of hands.entries()) {
        const back: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
          turns[index]!,
        );
        const backward = prepareAbout(hand.origin, back);
        const { roundoff } = hand;
        for (const item of hand.shapes) {
          function point(p: IAutoMovieVector3): IAutoMovieVector3 {
            return item.carrier === index
              ? p
              : backward(item.carrier < 0 ? p : forward[item.carrier]!(p));
          }
          const centre: IAutoMovieVector3 = point(item.sphere.centre);
          const distance: number = AutoMovieEngineVector3.distance(
            centre,
            hand.hand,
          );
          // Resolve the entire contact neighbourhood with the original world
          // predicate, including frames too distant to represent one such
          // displacement at the running world coordinates.
          if (
            roundoff <=
            Number.EPSILON *
              Math.max(hand.far, AutoMovieEngineVector3.length(centre))
          )
            return undefined;
          if (Math.abs(distance - item.reach) <= roundoff) return undefined;
          if (distance >= item.reach) continue;
          const pose: IAutoMovieRigidTransform =
            item.carrier === index
              ? item.pose
              : {
                  position: point(item.pose.position),
                  rotation: AutoMovieEngineQuaternion.multiply(
                    back,
                    item.carrier < 0
                      ? item.pose.rotation
                      : AutoMovieEngineQuaternion.multiply(
                          turns[item.carrier]!,
                          item.pose.rotation,
                        ),
                  ),
                };
          const segmentDistance: (
            from: IAutoMovieVector3,
            to: IAutoMovieVector3,
          ) => number =
            item.distance(pose);
          for (const digit of hand.digits)
            for (let i: number = 1; i < digit.points.length; ++i) {
              const depth: number =
                digit.radii[i - 1]! -
                segmentDistance(digit.points[i - 1]!, digit.points[i]!);
              if (Math.abs(depth) <= roundoff) return undefined;
              if (depth > 0) return true;
            }
        }
      }
      return false;
    };
  };
}

/**
 * A hand of a standing posture; none where the arm does not carry the whole
 * hand.
 */
function prepareHand(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  left: readonly AutoMovieHumanoidBone[],
  right: readonly AutoMovieHumanoidBone[],
  carried: readonly AutoMovieHumanoidBone[],
): HangingArm | undefined {
  if (!carried.includes(`${side}Hand`)) return undefined;
  const chains: IAutoMovieCurlChainUntilContact.IChain[] = [];
  try {
    const grip = prepareHumanGripChain(body, side);
    for (const digit of HUMAN_DIGIT_NAMES) {
      const chain: IAutoMovieCurlChainUntilContact.IChain = grip(digit);
      if (
        !chain.bones.every((bone: AutoMovieHumanoidBone): boolean =>
          carried.includes(bone),
        )
      )
        return undefined;
      chains.push(chain);
    }
  } catch (refused) {
    // A chain's refusal is held until the hand's turn.
    return (): IHangingHand => {
      throw refused;
    };
  }
  const shoulder: number = AutoMovieEngineBoneIndex[`${side}UpperArm`];
  const wrist: number = AutoMovieEngineBoneIndex[`${side}Hand`];
  const measure: number = body.measure.hand;
  const digits = chains.map((chain) => ({
    points: prepareReadHumanDigitPhalanges(chain),
    radii: chain.radii,
  }));
  return (
    bones: IAutoMovieResolvedBones,
    placed: readonly IAutoMovieMotionHumanColliders.IPlaced[],
  ): IHangingHand => {
    const origin: IAutoMovieVector3 = bones[shoulder]!.worldPosition;
    const hand: IAutoMovieVector3 = bones[wrist]!.worldPosition;
    // A shoulder bin of the original bisection moves a point at radius r by at
    // most 2 r sin(bin/2).
    const radius: number =
      AutoMovieEngineVector3.distance(hand, origin) + measure;
    return {
      shoulder,
      origin,
      inverse: AutoMovieEngineQuaternion.inverse(
        bones[shoulder]!.worldRotation,
      ),
      far: AutoMovieEngineVector3.length(origin),
      hand,
      roundoff:
        2 * radius * Math.sin((AutoMovieEngineRomTolerance * Math.PI) / 360),
      digits: digits.map(
        ({ points, radii }): IHangingDigit => ({
          points: points(bones),
          radii,
        }),
      ),
      shapes: placed.flatMap((collider): IHangingShape[] =>
        collider.bone.startsWith(side) &&
        (HUMAN_HAND_OWN_BONES.test(collider.bone.slice(side.length)) ||
          collider.bone === `${side}LowerArm`)
          ? []
          : collider.shapes.map((shape): IHangingShape => {
              const sphere: IHumanBall = prepareHumanShapeFramingSphere(shape)(
                collider.pose,
              );
              return {
                distance: AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(shape),
                pose: collider.pose,
                sphere,
                reach: sphere.radius + measure,
                carrier: left.includes(collider.bone)
                  ? 0
                  : right.includes(collider.bone)
                    ? 1
                    : -1,
              };
            }),
      ),
    };
  };
}

type HangingArm = (
  bones: IAutoMovieResolvedBones,
  placed: readonly IAutoMovieMotionHumanColliders.IPlaced[],
) => IHangingHand;

/**
 * A hand and its original posed digit capsules under the standing shoulder: the
 * shoulder's place in the posed list, its point, the inverse of its turn and
 * its distance from the world's origin, and the displacement the original
 * predicate cannot resolve.
 */
interface IHangingHand {
  shoulder: number;
  origin: IAutoMovieVector3;
  inverse: IAutoMovieQuaternion;
  far: number;
  hand: IAutoMovieVector3;
  roundoff: number;
  digits: IHangingDigit[];
  shapes: IHangingShape[];
}

/**
 * World-metre centres of successive phalanges and each phalanx's capsule
 * radius, by the segment it starts.
 */
interface IHangingDigit {
  points: readonly IAutoMovieVector3[];
  radii: readonly number[];
}

/**
 * A body's placed shape and its carrying shoulder index, or -1 for the fixed
 * trunk.
 */
interface IHangingShape {
  distance: ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance>;
  pose: IAutoMovieRigidTransform;
  sphere: IHumanBall;
  reach: number;
  carrier: number;
}

/**
 * Rotate a world point about an unchanged world origin.
 */
function prepareAbout(
  origin: IAutoMovieVector3,
  turn: IAutoMovieQuaternion,
): (point: IAutoMovieVector3) => IAutoMovieVector3 {
  return (point: IAutoMovieVector3): IAutoMovieVector3 =>
    AutoMovieEngineVector3.add(
      origin,
      AutoMovieEngineQuaternion.rotateVector(
        turn,
        AutoMovieEngineVector3.subtract(point, origin),
      ),
    );
}
