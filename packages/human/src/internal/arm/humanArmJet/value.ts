import type { AutoMovieVector3Jet2, AutoMovieVector3Tuple } from "@automovie/interface";

export function value(a: AutoMovieVector3Jet2): AutoMovieVector3Tuple {
  return [a[0][0], a[1][0], a[2][0]];
}
