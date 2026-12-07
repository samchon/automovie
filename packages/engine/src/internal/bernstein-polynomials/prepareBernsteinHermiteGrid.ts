import type {
  AutoMovieBernsteinGrid64,
  AutoMovieBernsteinPolynomial64,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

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
  return [
    aa,
    addBernsteinVector(aa, elevateBernsteinVector(da, degree), length / 3),
    addBernsteinVector(bb, elevateBernsteinVector(db, degree), -length / 3),
    bb,
  ];
}
