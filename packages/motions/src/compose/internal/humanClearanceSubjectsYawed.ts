import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieQuaternion } from "@automovie/interface";

/*
 * A turn about world +Y, degrees.
 */
export function humanClearanceSubjectsYawed(degrees: number): IAutoMovieQuaternion {
  return AutoMovieEngineQuaternion.fromAxisAngle({ x: 0, y: 1, z: 0 }, degrees);
}
