import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieQuaternion } from "@automovie/interface";

/**
 * Private unchanged forward roll axis.
 */
export const HUMAN_FOOT_ROTATION_ROLL: (angleDeg: number) => IAutoMovieQuaternion =
  AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 });
