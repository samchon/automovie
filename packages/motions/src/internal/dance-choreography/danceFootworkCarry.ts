import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanDanceTrajectory,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanArmTargetGoal } from "../arm-targeting/prepareHumanArmTargetGoal";
import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { danceFootworkAbove } from "./danceFootworkAbove";

/**
 * The carriage row: the hips on the caller's world path and heading, the root
 * back-solved from them, and the caller's joints written over.
 *
 * @param body The dancer's body.
 * @param duration The action's seconds.
 * @param hips The hips' world point at an action second.
 * @param yaw The heading at an action second, degrees.
 * @param joints The joints written at an action second; those of the legs are
 * left to the feet's rows.
 * @param hands The hands' targets at an action second, if the dance places
 * them.
 * @returns The row.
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
        joints: { ...posture.joints, ...danceFootworkAbove(joints(t)) },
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
