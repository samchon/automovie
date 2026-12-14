import type {
  AutoMovieBernsteinGrid64,
  AutoMovieBernsteinPolynomial64,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import { evaluateBernsteinVector } from "./evaluateBernsteinVector";

/**
 * Evaluate the outer grid parameter while retaining the complete cross-path
 * coefficients.
 */
export function evaluateBernsteinGrid(
  g: AutoMovieBernsteinGrid64,
  t: number,
): AutoMovieBernsteinPolynomial64 {
  return g[0]!.map(
    (_: AutoMovieVector3Tuple, i: number): AutoMovieVector3Tuple =>
      evaluateBernsteinVector(
        g.map(
          (p: AutoMovieBernsteinPolynomial64): AutoMovieVector3Tuple => p[i]!,
        ),
        t,
      ),
  );
}
