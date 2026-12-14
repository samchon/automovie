import { AutoMovieCoreQuaternion } from "@automovie/core";
import type { IAutoMovieQuaternion } from "@automovie/interface";

/**
 * Private intrinsic left-axis pitch geometry.
 */
export const PITCH: (angleDeg: number) => IAutoMovieQuaternion =
  AutoMovieCoreQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 });
