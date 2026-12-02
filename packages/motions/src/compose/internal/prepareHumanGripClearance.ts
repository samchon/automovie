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
} from "@automovie/interface";

import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { HUMAN_GRIP_CLOSING } from "./HUMAN_GRIP_CLOSING";
import { prepareHumanGripBones } from "./humanGripBones";
import type { IHumanGripPressed } from "./IHumanGripPressed";
import { prepareHumanGripPhalanges } from "./humanGripPhalanges";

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
 * Parameter pressed: The phalanges let sink `by` metres deeper than the rest:
 * each of their gaps counts `by` more (a pinch's pads bearing on the support
 * under the item, `PAD`).
 * Returns: The least gap, metres, negative inside, for the digit angles, the
 * wrist and the colliders in the world; a query given `stop` returns the
 * first gap below it instead, as soon as one is found.
 */
export function prepareHumanGripClearance(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  pressed?: IHumanGripPressed,
): (
  joints: IAutoMovieMotionHumanPosture["joints"],
  hand: IAutoMovieMotionHumanHand.IWrist,
  colliders: readonly IAutoMovieCurlChainUntilContact.ICollider[],
  stop?: number,
) => number {
  const bonesOf: ReturnType<typeof prepareHumanGripBones> =
    prepareHumanGripBones(side);
  const names: AutoMovieHumanoidBone[] = HUMAN_GRIP_CLOSING.power.flatMap(
    (digit: IAutoMovieMotionHumanGrip.Digit): AutoMovieHumanoidBone[] =>
      bonesOf(digit),
  );
  const wrist: AutoMovieHumanoidBone =
    side === "left" ? "leftHand" : "rightHand";
  const rest: IAutoMovieResolvedBone = preparePoseBones(body, [wrist])({
    skeleton: body.skeleton.id,
    root: null,
    joints: [],
  })[AutoMovieEngineBoneIndex[wrist]]!;
  const groups: readonly IGroup[] =
    pressed === undefined
      ? [{ phalanges: prepareHumanGripPhalanges(body, names), by: 0 }]
      : [
          {
            phalanges: prepareHumanGripPhalanges(
              body,
              names.filter(
                (name: AutoMovieHumanoidBone): boolean =>
                  !pressed.bones.includes(name),
              ),
            ),
            by: 0,
          },
          {
            phalanges: prepareHumanGripPhalanges(
              body,
              names.filter((name: AutoMovieHumanoidBone): boolean =>
                pressed.bones.includes(name),
              ),
            ),
            by: pressed.by,
          },
        ];
  return (joints, hand, colliders, stop = -Infinity): number => {
    const carry: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      rest.worldRotation,
      AutoMovieEngineQuaternion.inverse(hand.rotation),
    );
    const solids: readonly ISolid[] = colliders.map(
      ({
        frame,
        shape,
      }: IAutoMovieCurlChainUntilContact.ICollider): ISolid => ({
        frame: {
          position: AutoMovieEngineVector3.add(
            rest.worldPosition,
            AutoMovieEngineQuaternion.rotateVector(
              carry,
              AutoMovieEngineVector3.subtract(frame.position, hand.point),
            ),
          ),
          rotation: AutoMovieEngineQuaternion.normalize(
            AutoMovieEngineQuaternion.multiply(carry, frame.rotation),
          ),
        },
        shape,
      }),
    );
    let least: number = Infinity;
    for (const { phalanges, by } of groups)
      for (const phalanx of phalanges(joints))
        for (const solid of solids) {
          least = Math.min(
            least,
            by +
              AutoMovieEnginePhysics.preparePhysicalShapePairDistance(
                phalanx.shape,
                solid.shape,
              )(phalanx.frame, solid.frame),
          );
          if (least < stop) return least;
        }
    return least;
  };
}

/* An object's collider in the rest hand's frame. */
type ISolid = Pick<
  IAutoMovieCurlChainUntilContact.ICollider,
  "frame" | "shape"
>;

/* Phalanges that sink alike, and how deep. */
interface IGroup {
  phalanges: ReturnType<typeof prepareHumanGripPhalanges>;
  by: number;
}
