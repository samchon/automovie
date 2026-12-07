import type {
  AutoMovieBernsteinPolynomial64,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import { multiplyBernsteinScalar } from "./multiplyBernsteinScalar";

/** Multiply each vector coordinate by a scalar Bernstein polynomial. */
export function multiplyBernsteinVector(
  a: readonly number[],
  b: readonly AutoMovieVector3Tuple[],
): AutoMovieBernsteinPolynomial64 {
  const axes: number[][] = [0, 1, 2].map((k: number): number[] =>
    multiplyBernsteinScalar(
      a,
      b.map((p: AutoMovieVector3Tuple): number => p[k]!),
    ),
  );
  return axes[0]!.map(
    (_: number, i: number): AutoMovieVector3Tuple =>
      axes.map((p: number[]): number => p[i]!) as AutoMovieVector3Tuple,
  );
}
