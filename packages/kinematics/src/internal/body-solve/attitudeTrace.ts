import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type { IAutoMovieQuaternion } from "@automovie/interface";

/** The trace of the rotation from one attitude to another: 3 where they agree, -1 half a turn apart. */
export function attitudeTrace(a: IAutoMovieQuaternion, b: IAutoMovieQuaternion): number {
  const cosine: number = Q.dot(a, b);
  return 4 * cosine * cosine - 1;
}
