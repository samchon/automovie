import { preparePointSegmentMeasurement } from "./preparePointSegmentMeasurement";
import { measureLength } from "./measureLength";
import type { IAutoMovieVector3 } from "@automovie/interface";

/** Prepare the Euclidean distance to a segment. */
export function preparePointSegmentLength(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
): (point: IAutoMovieVector3) => number {
  return preparePointSegmentMeasurement(a, b, measureLength);
}
