import { AutoMovieCoreQuaternion } from "@automovie/core";
import type { IAutoMovieQuaternion } from "@automovie/interface";

/**
 * Private intrinsic forward-axis roll geometry.
 */
export const ROLL: (angleDeg: number) => IAutoMovieQuaternion =
  AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 });
