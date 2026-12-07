import type { IAutoMovieVector3 } from "@automovie/interface";

import { squaredLength } from "../squaredLength";
import { preparePointSegmentMeasurement } from "./preparePointSegmentMeasurement";

/** Prepare the squared Euclidean distance to a segment. */
export function preparePointSegmentSquaredLength(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
): (point: IAutoMovieVector3) => number {
  return preparePointSegmentMeasurement(a, b, squaredLength);
}
