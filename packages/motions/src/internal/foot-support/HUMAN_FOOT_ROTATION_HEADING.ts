import { AutoMovieCoreQuaternion } from "@automovie/core";
import type { IAutoMovieQuaternion } from "@automovie/interface";

/**
 * Private unchanged yaw axis shared only as axis-angle scalar preparation.
 */
export const HUMAN_FOOT_ROTATION_HEADING: (
  angleDeg: number,
) => IAutoMovieQuaternion =
  AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
