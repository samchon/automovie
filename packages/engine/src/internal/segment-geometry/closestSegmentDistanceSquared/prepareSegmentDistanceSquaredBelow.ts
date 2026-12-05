import type { IAutoMovieVector3 } from "@automovie/interface";

import { segmentResidualDistance } from "../segmentResidualDistance";
import { squaredLength } from "../squaredLength";
import { ORDINARY_MAX } from "./ORDINARY_MAX";
import { ORDINARY_MIN } from "./ORDINARY_MIN";
import { readResidual } from "./readResidual";
import { ROUNDING_GUARD } from "./ROUNDING_GUARD";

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
