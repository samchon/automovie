import type {
  AutoMovieBernsteinPolynomial64,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import { thirdBernsteinVector } from "./thirdBernsteinVector";

/** Partition one scalar path into three exact consecutive restrictions. */
export function thirdBernsteinScalar(c: readonly number[]): number[][] {
  return thirdBernsteinVector(
    c.map((x: number): AutoMovieVector3Tuple => [x, 0, 0]),
  ).map((p: AutoMovieBernsteinPolynomial64): number[] =>
    p.map((v: AutoMovieVector3Tuple): number => v[0]),
  );
}
