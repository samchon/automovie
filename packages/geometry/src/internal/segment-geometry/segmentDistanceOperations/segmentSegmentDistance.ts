import { IAutoMovieVector3 } from "@automovie/interface";

import { readResidual } from "../closestSegmentDistanceSquared/readResidual";
import { segmentResidualDistance } from "../segmentResidualDistance";

/**
 * Minimum separation of bounded segments in one metre coordinate frame. The
 * closest-pair owner supplies both this scalar and the contact-normal
 * witnesses. Its collapsed-segment, finite-arithmetic and binary64 precision
 * contract applies here too. Inputs are unchanged.
 */
export function segmentSegmentDistance(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  c: IAutoMovieVector3,
  d: IAutoMovieVector3,
): number {
  return readResidual(a, b, c, d, segmentResidualDistance);
}
