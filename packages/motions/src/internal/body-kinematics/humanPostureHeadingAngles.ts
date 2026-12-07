import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { GIMBAL } from "./human-posture-heading-angles/GIMBAL";
import type {
  HumanPostureHeadingAnglesResult,
} from "./human-posture-heading-angles/HumanPostureHeadingAnglesResult";

/**
 * Read the original three world axes, then apply the same degree atan2/asin
 * formulas in order.
 */
export function humanPostureHeadingAngles(
  rotation: IAutoMovieQuaternion,
): Pick<IAutoMovieMotionHumanPosture, HumanPostureHeadingAnglesResult> {
  const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    rotation,
    {
      x: 0,
      y: 0,
      z: 1,
    },
  );
  const left: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    rotation,
    {
      x: 1,
      y: 0,
      z: 0,
    },
  );
  const up: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    rotation,
    {
      x: 0,
      y: 1,
      z: 0,
    },
  );
  const degrees: number = 180 / Math.PI;
  const pitch: number =
    -Math.asin(Math.max(-1, Math.min(1, forward.y))) * degrees;
  // Pitched a quarter turn the forward axis is vertical, so yaw and roll
  // turn about the same line and only their difference is defined; the
  // readings of `forward` and of `left.y`/`up.y` are then rounding noise.
  // There the roll is read as zero and the whole turn as yaw, from the left
  // axis, which the pitch leaves level: the standard gimbal branch of a
  // Y-X-Z decomposition, exact at the singular pitch.
  if (Math.hypot(forward.x, forward.z) < GIMBAL)
    return {
      yaw: Math.atan2(-left.z, left.x) * degrees,
      pitch,
      roll: 0,
    };
  return {
    yaw: Math.atan2(forward.x, forward.z) * degrees,
    pitch,
    roll: Math.atan2(left.y, up.y) * degrees,
  };
}
