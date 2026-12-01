import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";
import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { HUMAN_ELBOW_POLE_FLEX } from "./HUMAN_ELBOW_POLE_FLEX";
import { HUMAN_ELBOW_POLE_POLE } from "./HUMAN_ELBOW_POLE_POLE";

/*
 * The pole of an arm.
 * Parameter body: The body.
 * Parameter posture: The posture whose arm is read, its limb goals stripped.
 * Parameter lower: The forearm bone, whose joint is the elbow.
 * Parameter hand: The hand bone.
 * Parameter at: The hand's world point in the posture.
 * Parameter elbow: The elbow's world point in the posture.
 * Returns: The pole, world metres; the elbow itself where the flexion moves no
 * hand.
 */
export function motionHumanElbowPole(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  lower: AutoMovieHumanoidBone,
  hand: AutoMovieHumanoidBone,
  at: IAutoMovieVector3,
  elbow: IAutoMovieVector3,
): IAutoMovieVector3 {
  const joint: readonly [number, number, number] = posture.joints[lower] ?? [
    0, 0, 0,
  ];
  const flexed: IAutoMovieVector3 = poseBones(
    body,
    resolveHumanPosture(body, {
      ...posture,
      joints: {
        ...posture.joints,
        [lower]: [joint[0] + HUMAN_ELBOW_POLE_FLEX, joint[1], joint[2]],
      },
    }).pose,
    [hand],
  )[AutoMovieEngineBoneIndex[hand]]!.worldPosition;
  const swing: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(flexed, at);
  if (AutoMovieEngineVector3.length(swing) <= 1e-9) return elbow;
  return AutoMovieEngineVector3.add(
    elbow,
    AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.normalize(swing),
      -HUMAN_ELBOW_POLE_POLE * AutoMovieEngineVector3.distance(at, elbow),
    ),
  );
}
