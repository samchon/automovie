import { AutoMovieCoreQuaternion } from "@automovie/core";
import type { IAutoMovieQuaternion } from "@automovie/interface";

/**
 * Private world-up yaw geometry.
 */
export const YAW: (angleDeg: number) => IAutoMovieQuaternion =
  AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
