import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IClosestSegmentParameters } from "./IClosestSegmentParameters";
import {
  prepareClosestSegment,
  solveClosestSegmentParameters,
} from "./solveClosestSegmentParameters";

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
  const first = prepareClosestSegment(a, b);
  const second = prepareClosestSegment(c, d);
  const along: IClosestSegmentParameters | null =
    solveClosestSegmentParameters(first, second);
  if (along === null) return 0;
  const { s, t }: IClosestSegmentParameters = along;
  const x: number = a.x + first.span.x * s - (c.x + second.span.x * t);
  const y: number = a.y + first.span.y * s - (c.y + second.span.y * t);
  const z: number = a.z + first.span.z * s - (c.z + second.span.z * t);
  return x * x + y * y + z * z;
}
