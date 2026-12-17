import { AutoMovieCoreQuaternion } from "@automovie/core";
import type { IAutoMovieQuaternion } from "@automovie/interface";

/**
 * The private unchanged negative lateral toe-flexion axis.
 */
export const HUMAN_FOOT_OFFSET_FLEXION: (
  angleDeg: number,
) => IAutoMovieQuaternion =
  AutoMovieCoreQuaternion.prepareAxisAngle({ x: -1, y: 0, z: 0 });
