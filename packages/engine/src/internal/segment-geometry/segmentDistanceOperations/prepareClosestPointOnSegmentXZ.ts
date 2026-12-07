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
  const flat = prepareClosestSegment(
    flatStart,
    flatEnd,
  );
  return (point: Pick<IAutoMovieVector3, "x" | "z">): IAutoMovieVector3 => {
    const query: IAutoMovieVector3 = { x: point.x, y: 0, z: point.z };
    return closestPreparedSegmentPoints(
      prepareClosestSegment(query, query),
      flat,
    ).pointB;
  };
}
