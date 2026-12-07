import type { IAutoMovieQuaternion } from "@automovie/interface";
import { AutoMovieEngineQuaternion } from "@automovie/engine";

/**
 * Private intrinsic forward-axis roll geometry.
 */
export const ROLL: (angleDeg: number) => IAutoMovieQuaternion =
  AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 });
