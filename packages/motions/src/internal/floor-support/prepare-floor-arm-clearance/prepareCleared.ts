import type {
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

import {
  prepareClearedHumanArm,
  prepareHumanArmClearanceRoom,
  preparePosedHumanArmClearance,
} from "../../arm-clearance/HumanArmClearance";
import {
  prepareResolveHumanPosture,
} from "../../body-kinematics/prepareResolveHumanPosture";
import type { Rooms } from "./Rooms";
import { armsOf } from "./armsOf";

/**
 * The posture with each arm kept within its allowed room.
 */
export function prepareCleared(
  body: IAutoMovieMotionHumanBody,
): (
  posture: IAutoMovieMotionHumanPosture,
  allowed: Readonly<Rooms>,
) => IAutoMovieMotionHumanPosture {
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const leftRoom: ReturnType<typeof prepareHumanArmClearanceRoom> =
    prepareHumanArmClearanceRoom(body, "left");
  const rightRoom: ReturnType<typeof prepareHumanArmClearanceRoom> =
    prepareHumanArmClearanceRoom(body, "right");
  const leftCleared: ReturnType<typeof prepareClearedHumanArm> =
    prepareClearedHumanArm(body, "left");
  const rightCleared: ReturnType<typeof prepareClearedHumanArm> =
    prepareClearedHumanArm(body, "right");
  const leftPosed: ReturnType<typeof preparePosedHumanArmClearance> =
    preparePosedHumanArmClearance("left");
  return (
    posture: IAutoMovieMotionHumanPosture,
    allowed: Readonly<Rooms>,
  ): IAutoMovieMotionHumanPosture => {
    const pose: IAutoMoviePose = resolve(posture).pose;
    const leftArm: IAutoMovieMotionHumanArmClearance.IArm = armsOf(pose).left;
    const left: IAutoMovieMotionHumanArmClearance.IArm | undefined =
      leftRoom(pose, leftArm) <= allowed.left
        ? undefined
        : leftCleared(allowed.left)(pose, leftArm);
    // The right arm reads the pose the left one was written into.
    const turned: IAutoMoviePose =
      left === undefined ? pose : leftPosed(pose, left);
    const rightArm: IAutoMovieMotionHumanArmClearance.IArm =
      armsOf(turned).right;
    const right: IAutoMovieMotionHumanArmClearance.IArm | undefined =
      rightRoom(turned, rightArm) <= allowed.right
        ? undefined
        : rightCleared(allowed.right)(turned, rightArm);
    return left === undefined && right === undefined
      ? posture
      : {
          ...posture,
          joints: {
            ...posture.joints,
            ...(left === undefined
              ? {}
              : { leftUpperArm: left.upper, leftLowerArm: left.lower }),
            ...(right === undefined
              ? {}
              : { rightUpperArm: right.upper, rightLowerArm: right.lower }),
          },
        };
  };
}
