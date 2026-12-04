import type { AutoMovieQuaternionTuple, AutoMovieVector3Tuple } from "@automovie/interface";
import { AutoMovieHumanSkeletonMath } from "../../../skeleton/AutoMovieHumanSkeletonMath";

import { dot } from "./dot";
import { cross } from "./cross";

export function arc(
  from: AutoMovieVector3Tuple,
  to: AutoMovieVector3Tuple,
): AutoMovieQuaternionTuple {
  const a: AutoMovieVector3Tuple = AutoMovieHumanSkeletonMath.unit(from);
  const b: AutoMovieVector3Tuple = AutoMovieHumanSkeletonMath.unit(to);
  const c: AutoMovieVector3Tuple = cross(a, b);
  const q: AutoMovieQuaternionTuple = [c[0], c[1], c[2], 1 + dot(a, b)];
  const n: number = Math.hypot(...q);
  return [q[0] / n, q[1] / n, q[2] / n, q[3] / n];
}
