import type { AutoMovieVector3Tuple, IAutoMovieHumanTrunkFeatureFrame } from "@automovie/interface";

import { dot } from "./dot";
import { cross } from "./cross";

export function create(
  origin: AutoMovieVector3Tuple,
  axis: AutoMovieVector3Tuple,
  up: AutoMovieVector3Tuple = [0, 1, 0],
): IAutoMovieHumanTrunkFeatureFrame.IFrame {
  const a: AutoMovieVector3Tuple = unit(axis);
  const d: number = dot(up, a);
  const u: AutoMovieVector3Tuple = unit([
    up[0] - d * a[0],
    up[1] - d * a[1],
    up[2] - d * a[2],
  ]);

  return { origin, axis: a, up: u, lateral: cross(a, u) };
}

/*
 * Unit vector; the zero vector stays zero.
 */
function unit(a: readonly number[]): AutoMovieVector3Tuple {
  const n: number = Math.hypot(a[0]!, a[1]!, a[2]!) || 1;

  return [a[0]! / n, a[1]! / n, a[2]! / n];
}
