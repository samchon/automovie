import type {
  AutoMovieBernsteinPolynomial64,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import { splitBernsteinVector } from "./splitBernsteinVector";

/** Partition one vector path into three exact consecutive restrictions. */
export function thirdBernsteinVector(
  c: readonly AutoMovieVector3Tuple[],
): AutoMovieBernsteinPolynomial64[] {
  const first: [AutoMovieBernsteinPolynomial64, AutoMovieBernsteinPolynomial64] =
      splitBernsteinVector(c, 1 / 3),
    rest: [AutoMovieBernsteinPolynomial64, AutoMovieBernsteinPolynomial64] =
      splitBernsteinVector(first[1], 0.5);
  return [first[0], ...rest];
}
