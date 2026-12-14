import type {
  AutoMovieVector3Tuple,
  IAutoMovieRationalBernsteinVector64,
} from "@automovie/interface";

import { scale } from "../curve/engineCurveMath64/scale";
import { sub } from "../curve/engineCurveMath64/sub";
import { differentiateBernsteinScalar } from "./differentiateBernsteinScalar";
import { differentiateBernsteinVector } from "./differentiateBernsteinVector";
import { evaluateBernsteinScalar } from "./evaluateBernsteinScalar";
import { evaluateBernsteinVector } from "./evaluateBernsteinVector";

/** Evaluate N/Q or its quotient derivative; a nonpositive denominator rejects. */
export function evaluateBernsteinRationalVector(
  r: IAutoMovieRationalBernsteinVector64,
  t: number,
  derivative: boolean = false,
): AutoMovieVector3Tuple {
  const n: AutoMovieVector3Tuple = evaluateBernsteinVector(r.numerator, t),
    q: number = evaluateBernsteinScalar(r.denominator, t);
  if (q <= 0) throw new Error("Nonpositive actual rational denominator");
  return derivative
    ? scale(
        sub(
          scale(
            evaluateBernsteinVector(
              differentiateBernsteinVector(r.numerator),
              t,
            ),
            q,
          ),
          scale(
            n,
            evaluateBernsteinScalar(
              differentiateBernsteinScalar(r.denominator),
              t,
            ),
          ),
        ),
        1 / (q * q),
      )
    : scale(n, 1 / q);
}
