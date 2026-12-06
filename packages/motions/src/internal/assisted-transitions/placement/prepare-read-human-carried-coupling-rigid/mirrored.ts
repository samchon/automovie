import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieEngineVector3 } from "@automovie/engine";

/**
 * A direction's two ends about an origin.
 */
export function mirrored(origin: IAutoMovieVector3, d: IAutoMovieVector3): number[] {
  const a: IAutoMovieVector3 = AutoMovieEngineVector3.add(origin, d);
  const b: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(origin, d);
  return [a.x, a.y, a.z, b.x, b.y, b.z];
}
