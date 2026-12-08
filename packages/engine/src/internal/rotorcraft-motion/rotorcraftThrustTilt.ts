import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";

/** Tilt of the required thrust from world +Y, in degrees. */
export function rotorcraftThrustTilt(lift: IAutoMovieVector3): number {
  return (
    Math.atan2(Math.hypot(lift.x, lift.z), lift.y) /
    AutoMovieEngineQuaternion.DEG2RAD
  );
}
