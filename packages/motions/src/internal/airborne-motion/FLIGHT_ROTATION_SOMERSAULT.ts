import { AutoMovieCoreQuaternion } from "@automovie/core";
import type { IAutoMovieQuaternion } from "@automovie/interface";

export const FLIGHT_ROTATION_SOMERSAULT: (
  degrees: number,
) => IAutoMovieQuaternion =
  AutoMovieCoreQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 });
