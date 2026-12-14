import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

// The centripetal knot interval: the square root of the chord.
export function knot(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return Math.sqrt(AutoMovieCoreVector3.distance(a, b));
}
