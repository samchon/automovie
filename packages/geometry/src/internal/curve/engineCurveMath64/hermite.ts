import type {
  AutoMovieVector3Tuple,
  IAutoMovieCurveMath64,
} from "@automovie/interface";

import { MINIMUM_NORMAL_BINARY64 } from "../../binary64/MINIMUM_NORMAL_BINARY64";
import { clone } from "./clone";
import { cubicFromHandles } from "./cubicFromHandles";
import { shortHermiteHandle } from "./shortHermiteHandle";

/**
 * Convert endpoint values and derivatives to cubic Bernstein coefficients.
 *
 * Derivatives are per unit of the positive interval `dy`, not of the unit
 * parameter.
 */
export function hermite(
  a: Readonly<AutoMovieVector3Tuple>,
  b: Readonly<AutoMovieVector3Tuple>,
  da: Readonly<AutoMovieVector3Tuple>,
  db: Readonly<AutoMovieVector3Tuple>,
  dy: number,
): IAutoMovieCurveMath64.Span {
  const factor: number = dy / 3;
  // Dividing a subnormal width first can erase a representable handle.
  if (Math.abs(factor) < MINIMUM_NORMAL_BINARY64)
    return [
      clone(a),
      shortHermiteHandle(a, da, dy),
      shortHermiteHandle(b, db, -dy),
      clone(b),
    ];
  return cubicFromHandles(a, b, da, db, factor);
}
