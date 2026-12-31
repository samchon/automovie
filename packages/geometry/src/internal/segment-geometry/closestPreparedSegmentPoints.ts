import type {
  IAutoMovieClosestSegmentPoints,
  IAutoMovieVector3,
} from "@automovie/interface";

import { copy } from "../vectors/vector3/copy";
import type { IClosestSegmentParameters } from "./IClosestSegmentParameters";
import type { IPreparedClosestSegment } from "./IPreparedClosestSegment";
import { segmentResidualDistance } from "./segmentResidualDistance";
import { solveClosestSegmentParameters } from "./solveClosestSegmentParameters";

/** Read two segments' closest witnesses and their distance. */
export function closestPreparedSegmentPoints(
  first: IPreparedClosestSegment,
  second: IPreparedClosestSegment,
): IAutoMovieClosestSegmentPoints {
  const along: IClosestSegmentParameters | null =
    solveClosestSegmentParameters(first, second);
  const { start: a, span: u }: IPreparedClosestSegment = first;
  const { start: c, span: v }: IPreparedClosestSegment = second;
  if (along === null)
    return { pointA: copy(a), pointB: copy(c), distance: 0 };
  const { s, t }: IClosestSegmentParameters = along;
  // A rounded span can lose the entire smaller endpoint.
  const pointA: IAutoMovieVector3 = s === 1 ? copy(first.end) : {
    x: a.x + u.x * s,
    y: a.y + u.y * s,
    z: a.z + u.z * s,
  };
  const pointB: IAutoMovieVector3 = t === 1 ? copy(second.end) : {
    x: c.x + v.x * t,
    y: c.y + v.y * t,
    z: c.z + v.z * t,
  };
  const distance: number = segmentResidualDistance(
    pointA.x - pointB.x,
    pointA.y - pointB.y,
    pointA.z - pointB.z,
  );
  return { pointA, pointB, distance };
}
