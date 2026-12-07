import type { IAutoMovieVector3 } from "@automovie/interface";

import { segmentResidualDistance } from "../segmentResidualDistance";
import { preparePointSegmentMeasurement } from "./preparePointSegmentMeasurement";

/** Prepare the Euclidean distance to a segment. */
export function preparePointSegmentLength(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
): (point: IAutoMovieVector3) => number {
  return preparePointSegmentMeasurement(a, b, segmentResidualDistance);
}
