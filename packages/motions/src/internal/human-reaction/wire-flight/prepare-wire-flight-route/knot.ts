import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

// The centripetal knot interval: the square root of the chord.
export function knot(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return Math.sqrt(AutoMovieEngineVector3.distance(a, b));
}
