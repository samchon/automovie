import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IClosestSegmentParameters } from "./IClosestSegmentParameters";
import { solveClosestSegmentParameters } from "./solveClosestSegmentParameters";

/**
 * Sum the squared witness differences without constructing witness points or
 * taking the final norm. FCL's `closestPtSegmentSegment` uses the same squared
 * norm in `capsule_capsule-inl.h` at ae86ecde7880.
 */
export function closestSegmentDistanceSquared(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  c: IAutoMovieVector3,
  d: IAutoMovieVector3,
): number {
  return readResidual(a, b, c, d, squaredLength);
}

export namespace closestSegmentDistanceSquared {
  /** Bind an ordinary squared threshold and retain the metre boundary. */
  export function prepareBelow(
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
      return solveClosestSegmentParameters.residualDistance(x, y, z) < radius;
    }
    return (
      a: IAutoMovieVector3,
      b: IAutoMovieVector3,
      c: IAutoMovieVector3,
      d: IAutoMovieVector3,
    ): boolean => readResidual(a, b, c, d, below);
  }
}

function readResidual<Result>(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  c: IAutoMovieVector3,
  d: IAutoMovieVector3,
  read: (x: number, y: number, z: number) => Result,
): Result {
  const first = solveClosestSegmentParameters.prepareClosestSegment(a, b);
  const second = solveClosestSegmentParameters.prepareClosestSegment(c, d);
  const along: IClosestSegmentParameters | null =
    solveClosestSegmentParameters(first, second);
  if (along === null) return read(0, 0, 0);
  const { s, t }: IClosestSegmentParameters = along;
  const x: number = a.x + first.span.x * s - (c.x + second.span.x * t);
  const y: number = a.y + first.span.y * s - (c.y + second.span.y * t);
  const z: number = a.z + first.span.z * s - (c.z + second.span.z * t);
  return read(x, y, z);
}

function squaredLength(x: number, y: number, z: number): number {
  return x * x + y * y + z * z;
}

// Keep squared norms away from the underflow and overflow edges. Ambiguous
// comparisons use the old scaled norm. The guard covers the products and
// sums here and the scaling, compensated sum, square root and rescaling in
// V8's three-argument Math.hypot (src/builtins/math.tq, FastMathHypot).
const ORDINARY_MIN: number = 2 ** -1000;
const ORDINARY_MAX: number = 2 ** 1000;
const ROUNDING_GUARD: number = 32 * Number.EPSILON;
