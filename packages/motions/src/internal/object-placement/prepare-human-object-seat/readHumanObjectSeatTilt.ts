import type {
  IAutoMovieMotionHumanSeated,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { humanPostureHeadingAngles } from "../../body-kinematics/humanPostureHeadingAngles";
import type { AutoMovieHumanSeatTiltAxis } from "./AutoMovieHumanSeatTiltAxis";

/**
 * A seat's pitch and roll in the world, as a posture's, when the seat is not
 * level.
 * Parameter rotation: The seat's world rotation.
 * Returns: The tilt, empty for a level seat.
 */
export function readHumanObjectSeatTilt(
  rotation: IAutoMovieQuaternion,
): Pick<IAutoMovieMotionHumanSeated.ISeat, AutoMovieHumanSeatTiltAxis> {
  const angles: ReturnType<typeof humanPostureHeadingAngles> =
    humanPostureHeadingAngles(rotation);
  return Math.abs(angles.pitch) < 1e-6 && Math.abs(angles.roll) < 1e-6
    ? {}
    : { pitch: angles.pitch, roll: angles.roll };
}
