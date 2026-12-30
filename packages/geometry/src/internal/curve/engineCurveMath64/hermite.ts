import type {
  AutoMovieVector3Tuple,
  IAutoMovieCurveMath64,
} from "@automovie/interface";

import { MINIMUM_NORMAL_BINARY64 } from "../../binary64/MINIMUM_NORMAL_BINARY64";
import { cubicFromHandles } from "./cubicFromHandles";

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
  const factor: number = dy / 3;
  // Dividing a subnormal width first can erase a representable handle.
  if (Math.abs(factor) < MINIMUM_NORMAL_BINARY64) {
    function offset(rate: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
      return [(dy * rate[0]) / 3, (dy * rate[1]) / 3, (dy * rate[2]) / 3];
    }
    return cubicFromHandles(a, b, offset(da), offset(db), 1);
  }
  return cubicFromHandles(a, b, da, db, factor);
}
