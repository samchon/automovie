import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieQuaternion } from "@automovie/interface";

export const FLIGHT_ROTATION_SOMERSAULT: (degrees: number) => IAutoMovieQuaternion =
  AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 });
