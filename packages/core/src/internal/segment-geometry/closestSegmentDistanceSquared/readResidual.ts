import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IClosestSegmentParameters } from "../IClosestSegmentParameters";
import { prepareClosestSegment } from "../prepareClosestSegment";
import { solveClosestSegmentParameters } from "../solveClosestSegmentParameters";

/** Read the residual between segments `ab` and `cd`'s closest pair. */
export function readResidual<Result>(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  c: IAutoMovieVector3,
  d: IAutoMovieVector3,
  read: (x: number, y: number, z: number) => Result,
): Result {
  const first = prepareClosestSegment(a, b);
  const second = prepareClosestSegment(c, d);
  const along: IClosestSegmentParameters | null =
    solveClosestSegmentParameters(first, second);
  if (along === null) return read(0, 0, 0);
  const { s, t }: IClosestSegmentParameters = along;
  const x: number = a.x + first.span.x * s - (c.x + second.span.x * t);
  const y: number = a.y + first.span.y * s - (c.y + second.span.y * t);
  const z: number = a.z + first.span.z * s - (c.z + second.span.z * t);
  return read(x, y, z);
}
