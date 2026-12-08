import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import {
  humanPostureHeadingAngles,
} from "../../body-kinematics/humanPostureHeadingAngles";
import { UP } from "../../reference-frames/UP";
import { LAID } from "./write-lying-orientation/LAID";

/** Set the lying body's heading and long-axis turn, in degrees. */
export function writeLyingOrientation(
  props: IAutoMovieMotionHumanPose.ILying,
): Pick<IAutoMovieMotionHumanPosture, "yaw" | "pitch" | "roll"> {
  const about: (angleDeg: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(UP);
  return humanPostureHeadingAngles(
    AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.multiply(about(props.yaw), LAID),
      about(props.turn),
    ),
  );
}
