import type { AutoMovieBernsteinPolynomial64, AutoMovieVector3Tuple } from "@automovie/interface";

import { add } from "../curve/engineCurveMath64/add";
import { scale } from "../curve/engineCurveMath64/scale";
import { elevateBernsteinVector } from "./elevateBernsteinVector";

/** Elevate to a common degree, then add the scaled vector polynomial. */
export function addBernsteinVector(
  a: readonly AutoMovieVector3Tuple[],
  b: readonly AutoMovieVector3Tuple[],
  factor: number = 1,
): AutoMovieBernsteinPolynomial64 {
  const degree: number = Math.max(a.length, b.length) - 1,
    x: AutoMovieBernsteinPolynomial64 = elevateBernsteinVector(a, degree),
    y: AutoMovieBernsteinPolynomial64 = elevateBernsteinVector(b, degree);
  return x.map(
    (p: AutoMovieVector3Tuple, i: number): AutoMovieVector3Tuple =>
      add(p, scale(y[i]!, factor)),
  );
}
