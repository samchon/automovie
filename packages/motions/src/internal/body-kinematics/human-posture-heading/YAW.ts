import type { IAutoMovieQuaternion } from "@automovie/interface";
import { AutoMovieEngineQuaternion } from "@automovie/engine";

/**
 * Private world-up yaw geometry.
 */
export const YAW: (angleDeg: number) => IAutoMovieQuaternion =
  AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
