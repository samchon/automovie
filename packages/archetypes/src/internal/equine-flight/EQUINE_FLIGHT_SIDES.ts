import { AutoMovieCoreQuaternion } from "@automovie/core";
import type { IAutoMovieQuaternion } from "@automovie/interface";

/**
 * Rotations whose lowest Y reads a part's least X, greatest X, least Z and
 * greatest Z.
 */
export const EQUINE_FLIGHT_SIDES: readonly IAutoMovieQuaternion[] = [
  AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(90),
  AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(-90),
  AutoMovieCoreQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(-90),
  AutoMovieCoreQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(90),
];
