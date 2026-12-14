import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A vector's horizontal unit direction, +Z when it has no horizontal length.
 */
export function horizontal(v: IAutoMovieVector3): IAutoMovieVector3 {
  const h: IAutoMovieVector3 = { x: v.x, y: 0, z: v.z };
  return AutoMovieCoreVector3.length(h) > 1e-9
    ? AutoMovieCoreVector3.normalize(h)
    : { x: 0, y: 0, z: 1 };
}
