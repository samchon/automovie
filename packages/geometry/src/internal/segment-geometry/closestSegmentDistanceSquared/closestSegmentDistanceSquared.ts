import type { IAutoMovieVector3 } from "@automovie/interface";

import { squaredLength } from "../squaredLength";
import { readResidual } from "./readResidual";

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
