import type { IAutoMovieVector3 } from "@automovie/interface";

import { powBinary64 } from "../../binary64/binary64Operations";
import { segmentResidualDistance } from "../segmentResidualDistance";
import { squaredLength } from "../squaredLength";
import { preparePointSegmentMeasurement } from "./preparePointSegmentMeasurement";

/** Prepare a strict distance limit for a nonnegative radius in metres. */
export function preparePointSegmentExceeds(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  radius: number,
): (point: IAutoMovieVector3) => boolean {
  const limit: number = radius * radius;
  if (limit < powBinary64(2, -1022) || limit > powBinary64(2, 1000))
    return preparePointSegmentMeasurement(
      a,
      b,
      (x, y, z): boolean => segmentResidualDistance(x, y, z) > radius,
    );
  // Leave room for the three products and two sums, the rounded radius
  // square, and the rounding of the original scaled Euclidean norm.
  const roundoff: number = 8 * Number.EPSILON * limit;
  const lower: number = limit - roundoff;
  const upper: number = limit + roundoff;
  return preparePointSegmentMeasurement(a, b, (x, y, z): boolean => {
    const squared: number = squaredLength(x, y, z);
    if (squared < lower) return false;
    if (squared > upper && squared <= Number.MAX_VALUE) return true;
    return segmentResidualDistance(x, y, z) > radius;
  });
}
