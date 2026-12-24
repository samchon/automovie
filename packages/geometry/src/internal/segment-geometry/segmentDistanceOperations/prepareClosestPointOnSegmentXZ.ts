import { IAutoMovieVector3 } from "@automovie/interface";

import { closestPreparedSegmentPoints } from "../closestPreparedSegmentPoints";
import { prepareClosestSegment } from "../prepareClosestSegment";

/**
 * Prepare the closest horizontal point on the closed start/end segment, with
 * returned Y zero. Exact coincident endpoints remain a point; every nonzero
 * span remains a segment. Coordinates share one metre frame. The shared
 * segment query's finite arithmetic admission and binary64 witness precision
 * apply after height is discarded.
 */
export function prepareClosestPointOnSegmentXZ(
  start: Pick<IAutoMovieVector3, "x" | "z">,
  end: Pick<IAutoMovieVector3, "x" | "z">,
): (point: Pick<IAutoMovieVector3, "x" | "z">) => IAutoMovieVector3 {
  const flatStart: IAutoMovieVector3 = { x: start.x, y: 0, z: start.z };
  const flatEnd: IAutoMovieVector3 = { x: end.x, y: 0, z: end.z };
  const flat = prepareClosestSegment(flatStart, flatEnd);
  // On an axis-aligned segment the interior witness is the query
  // coordinate itself. Reconstructing start + t * span can move even a
  // point exactly on a support line by a representable step.
  const axis = start.z === end.z ? "x" : start.x === end.x ? "z" : undefined;
  const low = axis ? Math.min(start[axis], end[axis]) : 0;
  const high = axis ? Math.max(start[axis], end[axis]) : 0;
  return (point: Pick<IAutoMovieVector3, "x" | "z">): IAutoMovieVector3 => {
    // Own span subtraction can overflow binary64 on wide representable segments.
    if (axis && high - low !== Infinity) {
      const value = Math.max(low, Math.min(high, point[axis]));
      return axis === "x"
        ? { x: value, y: 0, z: flatStart.z }
        : { x: flatStart.x, y: 0, z: value };
    }
    const query: IAutoMovieVector3 = { x: point.x, y: 0, z: point.z };
    return closestPreparedSegmentPoints(
      prepareClosestSegment(query, query),
      flat,
    ).pointB;
  };
}
