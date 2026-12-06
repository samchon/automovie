import type {
  IAutoMovieMotionHumanActionContext,
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanArmTarget,
  AutoMovieHumanoidBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import { prepareResolveHumanPosture } from "../prepareResolveHumanPosture";
import { preparePoseBones } from "../preparePoseBones";
import {
  prepareRotation,
} from "../../hand-placement/human-hand/prepareRotation";
import { REACH as THROW_OBJECT_BALANCE_REACH } from "./REACH";
import { DROP as THROW_OBJECT_BALANCE_DROP } from "./DROP";
import { AHEAD as THROW_OBJECT_BALANCE_AHEAD } from "./AHEAD";
import {
  prepareHumanFramePoint,
} from "../../reference-frames/prepareHumanFramePoint";

/**
 * The balance hand's target under a posture.
 */
export function prepareTarget(
  body: IAutoMovieMotionHumanActionContext["body"],
  side: AutoMovieHumanSide,
): (
  posture: IAutoMovieMotionHumanPosture,
) => IAutoMovieMotionHumanArmTarget.ITarget {
  const arm: number = body.measure.upperArm + body.measure.forearm;
  const out: number = side === "left" ? 1 : -1;
  const shoulderBone: AutoMovieHumanoidBone =
    side === "left" ? "leftUpperArm" : "rightUpperArm";
  const index: number = AutoMovieEngineBoneIndex[shoulderBone];
  const resolve = prepareResolveHumanPosture(body);
  const frames = preparePoseBones(body, [shoulderBone]);
  const rotation = prepareRotation(side);
  const reach: IAutoMovieVector3 = {
    x: out * THROW_OBJECT_BALANCE_REACH * arm,
    y: -THROW_OBJECT_BALANCE_DROP * arm,
    z: THROW_OBJECT_BALANCE_AHEAD * arm,
  };
  const aside: IAutoMovieVector3 = { x: out, y: 0, z: 0 };
  const under: IAutoMovieVector3 = { x: 0, y: -0.15 * arm, z: -0.15 * arm };
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const down: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };
  return (
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanArmTarget.ITarget => {
    const shoulder: IAutoMovieVector3 = frames(
      resolve({ ...posture, limbs: {} }).pose,
    )[index]!.worldPosition;
    const point: IAutoMovieVector3 = prepareHumanFramePoint({
      origin: shoulder,
      yaw: posture.yaw,
    })(reach);
    const direction = prepareHumanFramePoint({
      origin: zero,
      yaw: posture.yaw,
    });
    return {
      surface: "palm",
      shape: "relaxed",
      point,
      rotation: rotation({ fingers: direction(aside), palm: down }),
      // The elbow halfway out, a little below and behind the line.
      bend: AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.prepareLerp(shoulder, point)(0.5),
        direction(under),
      ),
    };
  };
}
