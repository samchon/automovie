import { AutoMovieCoreQuaternion } from "@automovie/core";
import type { IAutoMovieQuaternion } from "@automovie/interface";

/**
 * Private unchanged lateral pitch axis; callers supply the original negative
 * pitch.
 */
export const HUMAN_FOOT_ROTATION_PITCH: (
  angleDeg: number,
) => IAutoMovieQuaternion =
  AutoMovieCoreQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 });
