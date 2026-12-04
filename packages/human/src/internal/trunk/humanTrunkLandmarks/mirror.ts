import type { AutoMovieVector3Tuple } from "@automovie/interface";

export function mirror(p: Readonly< AutoMovieVector3Tuple>): AutoMovieVector3Tuple {
  return [p[0], p[1], -p[2]];
}
