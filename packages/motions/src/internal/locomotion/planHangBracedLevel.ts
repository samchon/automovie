import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A direction made level and unit.
 */
export function planHangBracedLevel(v: IAutoMovieVector3): IAutoMovieVector3 {
  return AutoMovieEngineVector3.normalize({ x: v.x, y: 0, z: v.z });
}
