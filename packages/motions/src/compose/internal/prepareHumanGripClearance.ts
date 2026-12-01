import {
  AutoMovieEngineBoneIndex,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieCurlChainUntilContact,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { poseBones } from "../../posture/internal/poseBones";
import { HUMAN_GRIP_CLOSING } from "./HUMAN_GRIP_CLOSING";
import { humanGripBones } from "./humanGripBones";
import type { IHumanGripPressed } from "./IHumanGripPressed";
import { humanGripPhalanges } from "./humanGripPhalanges";

/*
 * Prepare a hand's clearance from an object: the least signed distance from
 * the phalanges of all five digits, posed by their angles at the body's own
 * capsule radii, to the object's colliders, with the hand at a world frame.
 * The colliders are carried into the rest hand's frame as `close` carries
 * them, so one rest-frame placement of the digits serves every wrist; a
 * grasp planner checks its hand for collision this way before each approach
 * step (GraspIt! `83a6d4c`, `src/robot.cpp`, `Hand::approachToContact`).
 * Parameter body: The body.
 * Parameter side: The hand.
 * Returns: The least gap, metres, negative inside, for the digit angles, the
 * wrist and the colliders in the world; a query given `stop` returns the
 * first gap below it instead, as soon as one is found. A query given
 * `pressed` lets those phalanges sink `by` metres deeper than the rest: each
 * of their gaps counts `by` more (a pinch's pads bearing on the support
 * under the item, `PAD`).
 */
export function prepareHumanGripClearance(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  joints: IAutoMovieMotionHumanPosture["joints"],
  hand: IAutoMovieMotionHumanHand.IWrist,
  colliders: readonly IAutoMovieCurlChainUntilContact.ICollider[],
  stop?: number,
  pressed?: IHumanGripPressed,
) => number {
  const names: AutoMovieHumanoidBone[] = HUMAN_GRIP_CLOSING.power.flatMap(
    (digit: IAutoMovieMotionHumanGrip.Digit): AutoMovieHumanoidBone[] =>
      humanGripBones(side, digit),
  );
  const rest: IAutoMovieResolvedBone = poseBones(
    body,
    { skeleton: body.skeleton.id, root: null, joints: [] },
    [`${side}Hand`],
  )[AutoMovieEngineBoneIndex[`${side}Hand`]]!;
  return (joints, hand, colliders, stop = -Infinity, pressed?): number => {
    const carry: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      rest.worldRotation,
      AutoMovieEngineQuaternion.inverse(hand.rotation),
    );
    const moved: IAutoMovieRigidTransform[] = colliders.map(
      (c: IAutoMovieCurlChainUntilContact.ICollider) => ({
        position: AutoMovieEngineVector3.add(
          rest.worldPosition,
          AutoMovieEngineQuaternion.rotateVector(
            carry,
            AutoMovieEngineVector3.subtract(c.frame.position, hand.point),
          ),
        ),
        rotation: AutoMovieEngineQuaternion.normalize(
          AutoMovieEngineQuaternion.multiply(carry, c.frame.rotation),
        ),
      }),
    );
    let least: number = Infinity;
    const groups: [readonly AutoMovieHumanoidBone[], number][] =
      pressed === undefined
        ? [[names, 0]]
        : [
            [
              names.filter(
                (name: AutoMovieHumanoidBone): boolean =>
                  !pressed.bones.includes(name),
              ),
              0,
            ],
            [
              names.filter((name: AutoMovieHumanoidBone): boolean =>
                pressed.bones.includes(name),
              ),
              pressed.by,
            ],
          ];
    for (const [group, by] of groups)
      for (const phalanx of humanGripPhalanges(body, joints, group))
        for (let i: number = 0; i < colliders.length; ++i) {
          least = Math.min(
            least,
            by +
              AutoMovieEnginePhysics.physicalShapePairDistance(
                phalanx.frame,
                phalanx.shape,
                moved[i]!,
                colliders[i]!.shape,
              ),
          );
          if (least < stop) return least;
        }
    return least;
  };
}
