import { AutoMovieCoreQuaternion } from "@automovie/core";
import type { IAutoMovieQuaternion } from "@automovie/interface";

/**
 * Private unchanged forward roll axis.
 */
export const HUMAN_FOOT_ROTATION_ROLL: (
  angleDeg: number,
) => IAutoMovieQuaternion =
  AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 });
