import type { IAutoMovieVector3 } from "@automovie/interface";

import { copy } from "../vectors/vector3/copy";
import type { IPreparedClosestSegment } from "./IPreparedClosestSegment";
import { segmentFromEndpoints } from "./segmentFromEndpoints";

/**
 * Own the endpoints and their span for repeated closest-pair reads.
 *
 * Admission still belongs to the pair read.
 */
export function prepareClosestSegment(
  start: IAutoMovieVector3,
  end: IAutoMovieVector3,
): IPreparedClosestSegment {
  return segmentFromEndpoints(copy(start), copy(end));
}
