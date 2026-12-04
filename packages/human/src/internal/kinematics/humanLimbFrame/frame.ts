import type { AutoMovieVector3Tuple, IAutoMovieLoftSectionFrame } from "@automovie/interface";

import { orthogonal } from "./orthogonal";
import { unit } from "./unit";
import { cross } from "./cross";

export function frame(
  origin: AutoMovieVector3Tuple,
  normal: AutoMovieVector3Tuple,
  u: AutoMovieVector3Tuple,
): IAutoMovieLoftSectionFrame {
  const n: AutoMovieVector3Tuple = unit(normal);
  const a: AutoMovieVector3Tuple = orthogonal(u, n);
  return { origin, u: a, v: cross(a, n) };
}
