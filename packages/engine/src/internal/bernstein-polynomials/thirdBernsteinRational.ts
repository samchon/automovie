import type {
  AutoMovieBernsteinPolynomial64,
  IAutoMovieRationalBernsteinVector64,
} from "@automovie/interface";

import { thirdBernsteinScalar } from "./thirdBernsteinScalar";
import { thirdBernsteinVector } from "./thirdBernsteinVector";

/**
 * Partition numerator and denominator together so the rational quotient is
 * unchanged.
 */
export function thirdBernsteinRational(
  r: IAutoMovieRationalBernsteinVector64,
): IAutoMovieRationalBernsteinVector64[] {
  const ns: AutoMovieBernsteinPolynomial64[] = thirdBernsteinVector(
      r.numerator,
    ),
    qs: number[][] = thirdBernsteinScalar(r.denominator);
  return ns.map(
    (
      n: AutoMovieBernsteinPolynomial64,
      i: number,
    ): IAutoMovieRationalBernsteinVector64 => ({
      numerator: n,
      denominator: qs[i]!,
    }),
  );
}
