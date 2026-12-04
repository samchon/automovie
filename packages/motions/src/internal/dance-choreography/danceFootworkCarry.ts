import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanDanceTrajectory,
  IAutoMovieMotionHumanPrimitive,
  AutoMovieHumanSide,
} from "@automovie/interface";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";

import { prepareHumanArmTargetGoal } from "../../compose/internal/prepareHumanArmTargetGoal";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";

/**
 * The carriage row: the hips on the caller's world path and heading, the root
 * back-solved from them, and the caller's joints written over.
 * Parameter body: The dancer's body.
 * Parameter duration: The action's seconds.
 * Parameter hips: The hips' world point at an action second.
 * Parameter yaw: The heading at an action second, degrees.
 * Parameter joints: The joints written at an action second; those of the legs are
 * left to the feet's rows.
 * Parameter hands: The hands' targets at an action second, if the dance places
 * them.
 * Returns: The row.
 */
export function danceFootworkCarry(
  body: IAutoMovieMotionHumanBody,
  duration: number,
  hips: (t: number) => IAutoMovieVector3,
  yaw: (t: number) => number,
  joints: (t: number) => IAutoMovieMotionHumanPosture["joints"],
  hands?: (t: number) => IAutoMovieMotionHumanDanceTrajectory.IHands,
): IAutoMovieMotionHumanPrimitive {
  const rest: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.hips]!;
  const goalOf: Record<
    AutoMovieHumanSide,
    ReturnType<typeof prepareHumanArmTargetGoal>
  > = {
    left: prepareHumanArmTargetGoal(body, "left"),
    right: prepareHumanArmTargetGoal(body, "right"),
  };
  return {
    channels: ["root", "trunk", "head", "leftArm", "rightArm"],
    reads: ["root", "trunk"],
    start: 0,
    end: duration,
    write: (
      posture: IAutoMovieMotionHumanPosture,
      t: number,
    ): IAutoMovieMotionHumanPosture => {
      const turned: IAutoMovieMotionHumanPosture = {
        ...posture,
        yaw: yaw(t),
        joints: { ...posture.joints, ...above(joints(t)) },
      };
      const placed: IAutoMovieMotionHumanDanceTrajectory.IHands =
        hands === undefined ? {} : hands(t);
      return {
        ...turned,
        limbs: {
          ...turned.limbs,
          ...(placed.left === undefined
            ? {}
            : { leftArm: goalOf.left(placed.left) }),
          ...(placed.right === undefined
            ? {}
            : { rightArm: goalOf.right(placed.right) }),
        },
        root: AutoMovieEngineVector3.subtract(
          hips(t),
          AutoMovieEngineQuaternion.rotateVector(
            humanPostureHeading(turned),
            rest,
          ),
        ),
      };
    },
  };
}

/**
 * The joints above the hips: the legs are the feet's rows'.
 */
function above(
  joints: IAutoMovieMotionHumanPosture["joints"],
): IAutoMovieMotionHumanPosture["joints"] {
  return Object.fromEntries(
    Object.entries(joints).filter(
      ([bone]: [string, unknown]): boolean => !LEGS.test(bone),
    ),
  );
}

/**
 * The bones the leg rows own.
 */
const LEGS: RegExp = /Leg|Foot|Toes|hips/;
