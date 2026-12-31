import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IClosestSegmentParameters } from "../IClosestSegmentParameters";
import { segmentFromEndpoints } from "../segmentFromEndpoints";
import { solveClosestSegmentParameters } from "../solveClosestSegmentParameters";

/** Read the residual between segments `ab` and `cd`'s closest pair. */
export function readResidual<Result>(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  c: IAutoMovieVector3,
  d: IAutoMovieVector3,
  read: (x: number, y: number, z: number) => Result,
): Result {
  const first = segmentFromEndpoints(a, b);
  const second = segmentFromEndpoints(c, d);
  const along: IClosestSegmentParameters | null =
    solveClosestSegmentParameters(first, second);
  if (along === null) return read(0, 0, 0);
  const { s, t }: IClosestSegmentParameters = along;
  // Keep the same endpoint reads as closestPreparedSegmentPoints.
  const ax: number = s === 1 ? b.x : a.x + first.span.x * s;
  const ay: number = s === 1 ? b.y : a.y + first.span.y * s;
  const az: number = s === 1 ? b.z : a.z + first.span.z * s;
  const bx: number = t === 1 ? d.x : c.x + second.span.x * t;
  const by: number = t === 1 ? d.y : c.y + second.span.y * t;
  const bz: number = t === 1 ? d.z : c.z + second.span.z * t;
  return read(ax - bx, ay - by, az - bz);
}
