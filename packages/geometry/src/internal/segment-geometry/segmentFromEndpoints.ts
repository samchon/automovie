import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IPreparedClosestSegment } from "./IPreparedClosestSegment";

/** Use private endpoint copies or borrow both endpoints for one synchronous read. */
export function segmentFromEndpoints(
  start: IAutoMovieVector3,
  end: IAutoMovieVector3,
): IPreparedClosestSegment {
  return {
    start,
    end,
    span: { x: end.x - start.x, y: end.y - start.y, z: end.z - start.z },
  };
}
