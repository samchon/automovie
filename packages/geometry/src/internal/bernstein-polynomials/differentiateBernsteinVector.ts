import type {
  AutoMovieBernsteinPolynomial64,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import { scale } from "../curve/engineCurveMath64/scale";
import { sub } from "../curve/engineCurveMath64/sub";

/**
 * Differentiate vector coefficients and apply the caller chart-scale factor.
 * A constant produces an empty coefficient array.
 */
export function differentiateBernsteinVector(
  c: readonly AutoMovieVector3Tuple[],
  factor: number = 1,
): AutoMovieBernsteinPolynomial64 {
  return c
    .slice(1)
    .map(
      (p: AutoMovieVector3Tuple, i: number): AutoMovieVector3Tuple =>
        scale(sub(p, c[i]!), (c.length - 1) * factor),
    );
}
