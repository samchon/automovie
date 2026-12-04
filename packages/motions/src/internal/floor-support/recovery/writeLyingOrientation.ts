import { UP } from "./UP";
import type {
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieEngineQuaternion } from "@automovie/engine";
import {
  humanPostureHeadingAngles,
} from "../../../posture/internal/humanPostureHeadingAngles";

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

const ACROSS: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };

/** The quarter turn back from standing to supine. */
const LAID: IAutoMovieQuaternion =
  AutoMovieEngineQuaternion.prepareAxisAngle(ACROSS)(-90);
