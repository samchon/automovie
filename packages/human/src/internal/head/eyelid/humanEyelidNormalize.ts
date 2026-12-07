import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Unit vector; a zero vector stays zero. */
export function humanEyelidNormalize(
  a: Readonly<AutoMovieVector3Tuple>,
): AutoMovieVector3Tuple {
  const length: number = Math.hypot(a[0], a[1], a[2]);
  return length > 0
    ? AutoMovieEngineSolidVector.scale(a, 1 / length)
    : [0, 0, 0];
}
