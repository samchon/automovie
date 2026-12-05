import { squaredLength } from "./squaredLength";
import { readResidual } from "./readResidual";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { segmentResidualDistance } from "../solveClosestSegmentParameters";

/** Bind an ordinary squared threshold and retain the metre boundary. */
export function prepareSegmentDistanceSquaredBelow(
  radius: number,
): (
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  c: IAutoMovieVector3,
  d: IAutoMovieVector3,
) => boolean {
  const threshold: number = radius * radius;
  const ordinary: boolean =
    radius > 0 && threshold >= ORDINARY_MIN && threshold <= ORDINARY_MAX;
  const lower: number = threshold * (1 - ROUNDING_GUARD);
  const upper: number = threshold * (1 + ROUNDING_GUARD);
  function below(x: number, y: number, z: number): boolean {
    if (ordinary) {
      const squared: number = squaredLength(x, y, z);
      if (squared >= ORDINARY_MIN && squared <= ORDINARY_MAX) {
        if (squared < lower) return true;
        if (squared > upper) return false;
      }
    }
    return segmentResidualDistance(x, y, z) < radius;
  }
  return (
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
    c: IAutoMovieVector3,
    d: IAutoMovieVector3,
  ): boolean => readResidual(a, b, c, d, below);
}

// Keep squared norms away from the underflow and overflow edges. Ambiguous
// comparisons use the old scaled norm. The guard covers the products and
// sums here and the scaling, compensated sum, square root and rescaling in
// V8's three-argument Math.hypot (src/builtins/math.tq, FastMathHypot).
const ORDINARY_MIN: number = 2 ** -1000;

const ORDINARY_MAX: number = 2 ** 1000;

const ROUNDING_GUARD: number = 32 * Number.EPSILON;
