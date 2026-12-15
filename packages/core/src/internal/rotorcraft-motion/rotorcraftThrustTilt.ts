import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieCoreQuaternion } from "../../math/algebra/AutoMovieCoreQuaternion";

/** Tilt of the required thrust from world +Y, in degrees. */
export function rotorcraftThrustTilt(lift: IAutoMovieVector3): number {
  return (
    Math.atan2(Math.hypot(lift.x, lift.z), lift.y) /
    AutoMovieCoreQuaternion.DEG2RAD
  );
}
