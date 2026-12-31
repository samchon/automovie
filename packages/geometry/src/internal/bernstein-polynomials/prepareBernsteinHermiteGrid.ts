import type {
  AutoMovieBernsteinGrid64,
  AutoMovieBernsteinPolynomial64,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import { MINIMUM_NORMAL_BINARY64 } from "../binary64/MINIMUM_NORMAL_BINARY64";
import { shortHermiteHandle } from "../curve/engineCurveMath64/shortHermiteHandle";
import { addBernsteinVector } from "./addBernsteinVector";
import { elevateBernsteinVector } from "./elevateBernsteinVector";

/**
 * Build four longitudinal rows from endpoint curves and full derivatives over
 * a physical chart length.
 */
export function prepareBernsteinHermiteGrid(
  a: readonly AutoMovieVector3Tuple[],
  b: readonly AutoMovieVector3Tuple[],
  da: readonly AutoMovieVector3Tuple[],
  db: readonly AutoMovieVector3Tuple[],
  length: number,
): AutoMovieBernsteinGrid64 {
  const degree: number =
      Math.max(a.length, b.length, da.length, db.length) - 1,
    aa: AutoMovieBernsteinPolynomial64 = elevateBernsteinVector(a, degree),
    bb: AutoMovieBernsteinPolynomial64 = elevateBernsteinVector(b, degree);
  const factor: number = length / 3;
  if (Math.abs(factor) < MINIMUM_NORMAL_BINARY64) {
    function handles(
      row: AutoMovieBernsteinPolynomial64,
      rates: readonly AutoMovieVector3Tuple[],
      width: number,
    ): AutoMovieBernsteinPolynomial64 {
      const aligned: readonly AutoMovieVector3Tuple[] =
        rates.length < row.length ? elevateBernsteinVector(rates, degree) : rates;
      return row.map((p: AutoMovieVector3Tuple, i: number): AutoMovieVector3Tuple =>
        shortHermiteHandle(p, aligned[i]!, width),
      );
    }
    return [aa, handles(aa, da, length), handles(bb, db, -length), bb];
  }
  return [aa, addBernsteinVector(aa, da, factor), addBernsteinVector(bb, db, -factor), bb];
}
