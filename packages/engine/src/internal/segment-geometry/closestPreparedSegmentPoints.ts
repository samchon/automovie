import type { IPreparedClosestSegment } from "./IPreparedClosestSegment";
import { solveClosestSegmentParameters } from "./solveClosestSegmentParameters";
import { segmentResidualDistance } from "./segmentResidualDistance";
import type {
  IAutoMovieClosestSegmentPoints,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { IClosestSegmentParameters } from "./IClosestSegmentParameters";

/* Read the closest witnesses and distance using the shared parameter solve. */
export function closestPreparedSegmentPoints(
  first: IPreparedClosestSegment,
  second: IPreparedClosestSegment,
): IAutoMovieClosestSegmentPoints {
  const along: IClosestSegmentParameters | null =
    solveClosestSegmentParameters(first, second);
  const { start: a, span: u }: IPreparedClosestSegment = first;
  const { start: c, span: v }: IPreparedClosestSegment = second;
  if (along === null)
    return { pointA: { ...a }, pointB: { ...c }, distance: 0 };
  const { s, t }: IClosestSegmentParameters = along;
  const pointA: IAutoMovieVector3 = {
    x: a.x + u.x * s,
    y: a.y + u.y * s,
    z: a.z + u.z * s,
  };
  const pointB: IAutoMovieVector3 = {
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
