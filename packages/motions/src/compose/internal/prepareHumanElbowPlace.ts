import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanPoseBones } from "../../internal/body-kinematics/IHumanPoseBones";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";

/*
 * The goal with its elbow placed toward a pole.
 * Parameter body: The body.
 * Parameter side: The arm.
 * Returns: The goal with `bend` at the elbow's place and `elbow: "placed"`, at
 * the posture the goal is written into, read for the shoulder, the arm goal,
 * whose `point` is the wrist, and the direction the elbow bends toward given
 * the unit shoulder-to-wrist direction, any vector off that line.
 */
export function prepareHumanElbowPlace(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  posture: IAutoMovieMotionHumanPosture,
  goal: IAutoMovieHumanLimbGoal,
  pole: (along: IAutoMovieVector3) => IAutoMovieVector3,
) => IAutoMovieHumanLimbGoal {
  const bone: AutoMovieHumanoidBone =
    side === "left" ? "leftUpperArm" : "rightUpperArm";
  const index: number = AutoMovieEngineBoneIndex[bone];
  const frames: IHumanPoseBones = preparePoseBones(body, [bone]);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const upper: number = body.measure.upperArm;
  const fore: number = body.measure.forearm;
  return (
    posture: IAutoMovieMotionHumanPosture,
    goal: IAutoMovieHumanLimbGoal,
    pole: (along: IAutoMovieVector3) => IAutoMovieVector3,
  ): IAutoMovieHumanLimbGoal => {
    const shoulder: IAutoMovieVector3 = frames(
      resolve({ ...posture, limbs: {} }).pose,
    )[index]!.worldPosition;
    const line: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      goal.point,
      shoulder,
    );
    const d: number = Math.min(
      upper + fore - 1e-6,
      AutoMovieEngineVector3.length(line),
    );
    const u: IAutoMovieVector3 =
      AutoMovieEngineVector3.length(line) > 1e-9
        ? AutoMovieEngineVector3.normalize(line)
        : { x: 0, y: -1, z: 0 };
    const toward: IAutoMovieVector3 = pole(u);
    const across: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      toward,
      AutoMovieEngineVector3.scale(u, AutoMovieEngineVector3.dot(toward, u)),
    );
    const w: IAutoMovieVector3 =
      AutoMovieEngineVector3.length(across) > 1e-9
        ? AutoMovieEngineVector3.normalize(across)
        : across;
    const cosine: number = Math.max(
      -1,
      Math.min(1, (upper * upper + d * d - fore * fore) / (2 * upper * d)),
    );
    return {
      ...goal,
      bend: AutoMovieEngineVector3.add(
        shoulder,
        AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.scale(u, upper * cosine),
          AutoMovieEngineVector3.scale(
            w,
            upper * Math.sqrt(1 - cosine * cosine),
          ),
        ),
      ),
      elbow: "placed",
    };
  };
}
