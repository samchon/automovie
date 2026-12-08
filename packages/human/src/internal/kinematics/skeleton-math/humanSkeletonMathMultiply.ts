import type { AutoMovieQuaternionTuple } from "@automovie/interface";

/** Hamilton product p q. */
export function humanSkeletonMathMultiply(
  p: AutoMovieQuaternionTuple,
  q: AutoMovieQuaternionTuple,
): AutoMovieQuaternionTuple {
  return [
    p[3] * q[0] + p[0] * q[3] + p[1] * q[2] - p[2] * q[1],
    p[3] * q[1] - p[0] * q[2] + p[1] * q[3] + p[2] * q[0],
    p[3] * q[2] + p[0] * q[1] - p[1] * q[0] + p[2] * q[3],
    p[3] * q[3] - p[0] * q[0] - p[1] * q[1] - p[2] * q[2],
  ];
}
