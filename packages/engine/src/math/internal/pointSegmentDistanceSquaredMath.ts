import type { IAutoMovieVector3 } from "@automovie/interface";

import { pointSegmentParameter } from "./pointSegmentParameter";

/*
 * The square of the same distance, without its square root.
 */
export function pointSegmentDistanceSquaredMath(
  point: IAutoMovieVector3,
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
): number {
  const along: number = pointSegmentParameter(point, a, b);
  const x: number = a.x + (b.x - a.x) * along - point.x;
  const y: number = a.y + (b.y - a.y) * along - point.y;
  const z: number = a.z + (b.z - a.z) * along - point.z;
  return x * x + y * y + z * z;
}
