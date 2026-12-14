import type {
  AutoMovieBernsteinPolynomial64,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import { splitBernsteinVector } from "./splitBernsteinVector";

/** Split a scalar polynomial using the same De Casteljau restriction. */
export function splitBernsteinScalar(
  c: readonly number[],
  t: number,
): [number[], number[]] {
  const out: [AutoMovieBernsteinPolynomial64, AutoMovieBernsteinPolynomial64] =
    splitBernsteinVector(
      c.map((x: number): AutoMovieVector3Tuple => [x, 0, 0]),
      t,
    );
  return out.map((p: AutoMovieBernsteinPolynomial64): number[] =>
    p.map((x: AutoMovieVector3Tuple): number => x[0]),
  ) as [number[], number[]];
}
