import type {
  AutoMovieBernsteinPolynomial64,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import { elevateBernsteinScalar } from "./elevateBernsteinScalar";

/** Raise each vector coordinate to one common Bernstein degree. */
export function elevateBernsteinVector(
  c: readonly AutoMovieVector3Tuple[],
  degree: number,
): AutoMovieBernsteinPolynomial64 {
  const axes: number[][] = [0, 1, 2].map((k: number): number[] =>
    elevateBernsteinScalar(
      c.map((p: AutoMovieVector3Tuple): number => p[k]!),
      degree,
    ),
  );
  return axes[0]!.map(
    (_: number, i: number): AutoMovieVector3Tuple =>
      axes.map((a: number[]): number => a[i]!) as AutoMovieVector3Tuple,
  );
}
