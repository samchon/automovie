import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieQuaternion } from "@automovie/interface";

/**
 * Rotations whose lowest Y reads a part's least X, greatest X, least Z and
 * greatest Z.
 */
export const EQUINE_FLIGHT_SIDES: readonly IAutoMovieQuaternion[] = [
  AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(90),
  AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(-90),
  AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(-90),
  AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(90),
];
