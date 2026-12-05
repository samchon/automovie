import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieQuaternion } from "@automovie/interface";

/**
 * Private unchanged yaw axis shared only as axis-angle scalar preparation.
 */
export const HUMAN_FOOT_ROTATION_HEADING: (angleDeg: number) => IAutoMovieQuaternion =
  AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
