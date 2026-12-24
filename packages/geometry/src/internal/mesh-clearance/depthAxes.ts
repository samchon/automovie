import type {
  AutoMovieMeshDepthAxis,
  IAutoMovieVector3,
} from "@automovie/interface";

import { cross } from "../vectors/vector3/cross";
import { normalize } from "../vectors/vector3/normalize";

const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const Y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const Z: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

/*
 * The right-handed unit frame `[u, v, depth]` that projects one depth
 * direction. A named axis keeps the other two axes, so its projection is exact.
 */
export function depthAxes(
  axis: AutoMovieMeshDepthAxis,
): readonly [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3] {
  if (axis === "x") return [Y, Z, X];
  if (axis === "y") return [Z, X, Y];
  if (axis === "z") return [X, Y, Z];
  const depth: IAutoMovieVector3 = normalize(axis);
  const [x, y, z]: number[] = [depth.x, depth.y, depth.z].map(Math.abs);
  const u: IAutoMovieVector3 = normalize(
    cross(x! <= y! && x! <= z! ? X : y! <= z! ? Y : Z, depth),
  );
  return [u, cross(depth, u), depth];
}
