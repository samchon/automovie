import type {
  AutoMovieQuaternionTuple,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import { humanSkeletonMathMultiply } from "./humanSkeletonMathMultiply";

/** Rotate v by unit quaternion q. */
export function humanSkeletonMathRotate(
  q: AutoMovieQuaternionTuple,
  v: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  const r: AutoMovieQuaternionTuple = humanSkeletonMathMultiply(
    humanSkeletonMathMultiply(q, [v[0], v[1], v[2], 0]),
    [-q[0], -q[1], -q[2], q[3]],
  );
  return [r[0], r[1], r[2]];
}
