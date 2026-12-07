import type {
  AutoMovieVector3Tuple,
  IAutoMovieCurveMath64,
} from "@automovie/interface";

import { add } from "./add";
import { clone } from "./clone";
import { scale } from "./scale";
import { sub } from "./sub";

/**
 * Convert endpoint values and derivatives to cubic Bernstein coefficients.
 *
 * Derivatives are per unit of the positive interval `dy`, not of the unit
 * parameter.
 */
export function hermite(
  a: AutoMovieVector3Tuple,
  b: AutoMovieVector3Tuple,
  da: AutoMovieVector3Tuple,
  db: AutoMovieVector3Tuple,
  dy: number,
): IAutoMovieCurveMath64.Span {
  return [
    clone(a),
    add(a, scale(da, dy / 3)),
    sub(b, scale(db, dy / 3)),
    clone(b),
  ];
}
