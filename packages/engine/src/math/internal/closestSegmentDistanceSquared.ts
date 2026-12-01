import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IClosestSegmentParameters } from "./IClosestSegmentParameters";
import { solveClosestSegmentParameters } from "./solveClosestSegmentParameters";

/*
 * The square of the distance between the same witnesses, without their points
 * or the square root: FCL's `closestPtSegmentSegment` returns the squared
 * distance too (FCL ae86ecd, `capsule_capsule-inl.h`).
 */
export function closestSegmentDistanceSquared(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  c: IAutoMovieVector3,
  d: IAutoMovieVector3,
): number {
  const along: IClosestSegmentParameters | null =
    solveClosestSegmentParameters(a, b, c, d);
  if (along === null) return 0;
  const { s, t }: IClosestSegmentParameters = along;
  const x: number = a.x + (b.x - a.x) * s - (c.x + (d.x - c.x) * t);
  const y: number = a.y + (b.y - a.y) * s - (c.y + (d.y - c.y) * t);
  const z: number = a.z + (b.z - a.z) * s - (c.z + (d.z - c.z) * t);
  return x * x + y * y + z * z;
}
