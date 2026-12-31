import type {
  AutoMovieBernsteinPolynomial64,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import { elevateBernsteinVector } from "./elevateBernsteinVector";

/** Elevate to a common degree, then add the scaled vector polynomial. */
export function addBernsteinVector(
  a: readonly AutoMovieVector3Tuple[],
  b: readonly AutoMovieVector3Tuple[],
  factor: number = 1,
): AutoMovieBernsteinPolynomial64 {
  const degree: number = Math.max(a.length, b.length) - 1;
  const x: readonly AutoMovieVector3Tuple[] =
    a.length < b.length ? elevateBernsteinVector(a, degree) : a;
  const y: readonly AutoMovieVector3Tuple[] =
    b.length < a.length ? elevateBernsteinVector(b, degree) : b;
  return x.map((p: AutoMovieVector3Tuple, i: number): AutoMovieVector3Tuple => {
    const q: AutoMovieVector3Tuple = y[i]!;
    return [p[0] + factor * q[0], p[1] + factor * q[1], p[2] + factor * q[2]];
  });
}
