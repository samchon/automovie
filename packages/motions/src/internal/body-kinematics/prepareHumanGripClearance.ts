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

import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { HUMAN_GRIP_CLOSING } from "../grasp/HUMAN_GRIP_CLOSING";
import type { IHumanGripPressed } from "../grasp/IHumanGripPressed";
import { prepareHumanGripBones } from "../pickup/prepareHumanGripBones";
import { prepareHumanGripPhalanges } from "./prepareHumanGripPhalanges";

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
 * Returns: The stage of the colliders, an object's fixed shapes with the
 * frames they stand at; it gives the least gap, metres, negative inside, for
 * the digit angles and the wrist in the world, each phalanx's distance to each
 * shape prepared once there; a query given `stop` returns the first gap below
 * it instead, as soon as one is found.
 */
export function prepareHumanGripClearance(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  pressed?: IHumanGripPressed,
): (
  colliders: readonly IAutoMovieCurlChainUntilContact.ICollider[],
) => (
  joints: IAutoMovieMotionHumanPosture["joints"],
  hand: IAutoMovieMotionHumanHand.IWrist,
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
  return (colliders) => {
    // Each group's phalanges are read in one order whatever the angles, so
    // each one's distance to each shape is prepared here, once, and read by
    // the phalanx's and the shape's place in the lists.
    const staged: readonly IStaged[] = groups.map(
      ({ phalanges, by }: IGroup): IStaged => ({
        phalanges,
        by,
        pairs: phalanges({}).map(
          (
            phalanx: IAutoMovieCurlChainUntilContact.ICollider,
          ): ReturnType<
            typeof AutoMovieEnginePhysics.preparePhysicalShapePairDistance
          >[] =>
            colliders.map(
              ({
                shape,
              }: IAutoMovieCurlChainUntilContact.ICollider): ReturnType<
                typeof AutoMovieEnginePhysics.preparePhysicalShapePairDistance
              > =>
                AutoMovieEnginePhysics.preparePhysicalShapePairDistance(
                  phalanx.shape,
                  shape,
                ),
            ),
        ),
      }),
    );
    return (joints, hand, stop = -Infinity): number => {
      const carry: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        rest.worldRotation,
        AutoMovieEngineQuaternion.inverse(hand.rotation),
      );
      const frames: readonly IAutoMovieRigidTransform[] = colliders.map(
        ({
          frame,
        }: IAutoMovieCurlChainUntilContact.ICollider): IAutoMovieRigidTransform => ({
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
        }),
      );
      let least: number = Infinity;
      for (const { phalanges, by, pairs } of staged)
        for (const [i, phalanx] of phalanges(joints).entries())
          for (const [j, solid] of frames.entries()) {
            least = Math.min(least, by + pairs[i]![j]!(phalanx.frame, solid));
            if (least < stop) return least;
          }
      return least;
    };
  };
}

/* A group's phalanges with each one's prepared distance to each shape. */
interface IStaged extends IGroup {
  pairs: readonly (readonly ReturnType<
    typeof AutoMovieEnginePhysics.preparePhysicalShapePairDistance
  >[])[];
}

/* Phalanges that sink alike, and how deep. */
interface IGroup {
  phalanges: ReturnType<typeof prepareHumanGripPhalanges>;
  by: number;
}
