import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A vector's horizontal unit direction, +Z when it has no horizontal length.
 */
export function horizontal(v: IAutoMovieVector3): IAutoMovieVector3 {
  const h: IAutoMovieVector3 = { x: v.x, y: 0, z: v.z };
  return AutoMovieEngineVector3.length(h) > 1e-9
    ? AutoMovieEngineVector3.normalize(h)
    : { x: 0, y: 0, z: 1 };
}
