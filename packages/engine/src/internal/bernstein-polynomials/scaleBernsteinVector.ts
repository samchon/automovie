import type {
  AutoMovieBernsteinPolynomial64,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import { scale } from "../curve/engineCurveMath64/scale";

/**
 * Multiply every vector coefficient by the same scalar without changing
 * degree.
 */
export function scaleBernsteinVector(
  a: readonly AutoMovieVector3Tuple[],
  factor: number,
): AutoMovieBernsteinPolynomial64 {
  return a.map((p: AutoMovieVector3Tuple): AutoMovieVector3Tuple =>
    scale(p, factor),
  );
}
