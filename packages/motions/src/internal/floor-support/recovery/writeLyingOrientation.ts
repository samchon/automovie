import { AutoMovieCoreQuaternion } from "@automovie/core";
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
    AutoMovieCoreQuaternion.prepareAxisAngle(UP);
  return humanPostureHeadingAngles(
    AutoMovieCoreQuaternion.multiply(
      AutoMovieCoreQuaternion.multiply(about(props.yaw), LAID),
      about(props.turn),
    ),
  );
}
