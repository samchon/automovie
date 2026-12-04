import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanPoseBones } from "../../internal/body-kinematics/IHumanPoseBones";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";
import { HUMAN_ELBOW_POLE_FLEX } from "../arm-trajectory/HUMAN_ELBOW_POLE_FLEX";
import { HUMAN_ELBOW_POLE_POLE } from "../arm-trajectory/HUMAN_ELBOW_POLE_POLE";

/*
 * The pole of an arm.
 * Parameter body: The body.
 * Parameter side: The arm, its forearm's joint the elbow.
 * Returns: The pole, world metres, at the posture whose arm is read, its limb
 * goals stripped, and the hand's and the elbow's world points in it; the elbow
 * itself where the flexion moves no hand.
 */
export function prepareHumanElbowPole(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  posture: IAutoMovieMotionHumanPosture,
  hand: IAutoMovieVector3,
  elbow: IAutoMovieVector3,
) => IAutoMovieVector3 {
  const left: boolean = side === "left";
  const frames: IHumanPoseBones = preparePoseBones(body, [
    left ? "leftHand" : "rightHand",
  ]);
  const index: number = left
    ? AutoMovieEngineBoneIndex.leftHand
    : AutoMovieEngineBoneIndex.rightHand;
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  return (
    posture: IAutoMovieMotionHumanPosture,
    hand: IAutoMovieVector3,
    elbow: IAutoMovieVector3,
  ): IAutoMovieVector3 => {
    const joint: readonly [number, number, number] = (left
      ? posture.joints.leftLowerArm
      : posture.joints.rightLowerArm) ?? [0, 0, 0];
    const bent: readonly [number, number, number] = [
      joint[0] + HUMAN_ELBOW_POLE_FLEX,
      joint[1],
      joint[2],
    ];
    const flexed: IAutoMovieVector3 = frames(
      resolve({
        ...posture,
        joints: left
          ? { ...posture.joints, leftLowerArm: bent }
          : { ...posture.joints, rightLowerArm: bent },
      }).pose,
    )[index]!.worldPosition;
    const swing: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      flexed,
      hand,
    );
    if (AutoMovieEngineVector3.length(swing) <= 1e-9) return elbow;
    return AutoMovieEngineVector3.add(
      elbow,
      AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.normalize(swing),
        -HUMAN_ELBOW_POLE_POLE * AutoMovieEngineVector3.distance(hand, elbow),
      ),
    );
  };
}
