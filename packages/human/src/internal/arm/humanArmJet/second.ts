import type { AutoMovieVector3Jet2, AutoMovieVector3Tuple } from "@automovie/interface";

export function second(a: AutoMovieVector3Jet2): AutoMovieVector3Tuple {
  return [a[0][2], a[1][2], a[2][2]];
}
