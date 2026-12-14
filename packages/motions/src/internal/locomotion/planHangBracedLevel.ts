import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A direction made level and unit.
 */
export function planHangBracedLevel(v: IAutoMovieVector3): IAutoMovieVector3 {
  return AutoMovieCoreVector3.normalize({ x: v.x, y: 0, z: v.z });
}
