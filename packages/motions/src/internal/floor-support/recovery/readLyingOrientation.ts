import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../../body-kinematics/humanPostureHeading";
import { FORWARD } from "../../reference-frames/FORWARD";
import { UP } from "../../reference-frames/UP";

/** Read the heading and the turn about the body's long axis, in degrees. */
export function readLyingOrientation(
  posture: Pick<IAutoMovieMotionHumanPosture, "yaw" | "pitch" | "roll">,
): IAutoMovieMotionHumanPose.ILying {
  const rotation: IAutoMovieQuaternion = humanPostureHeading(posture);
  const head: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    rotation,
    UP,
  );
  const chest: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    rotation,
    FORWARD,
  );
  const yaw: number = (Math.atan2(-head.x, -head.z) * 180) / Math.PI;
  const left: IAutoMovieVector3 = {
    x: Math.cos((yaw * Math.PI) / 180),
    y: 0,
    z: -Math.sin((yaw * Math.PI) / 180),
  };
  return {
    yaw,
    turn:
      (Math.atan2(AutoMovieEngineVector3.dot(chest, left), chest.y) * 180) /
      Math.PI,
  };
}
