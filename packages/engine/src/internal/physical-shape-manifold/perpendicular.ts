import type { IAutoMovieVector3 } from "@automovie/interface";

import { cross } from "../vectors/vector3";
import { length } from "../vectors/vector3";
import { scale } from "../vectors/vector3";

/*
 * A unit vector perpendicular to a unit vector.
 */
export function perpendicular(n: IAutoMovieVector3): IAutoMovieVector3 {
  const seed: IAutoMovieVector3 =
    Math.abs(n.x) <= Math.abs(n.y) && Math.abs(n.x) <= Math.abs(n.z)
      ? { x: 1, y: 0, z: 0 }
      : Math.abs(n.y) <= Math.abs(n.z)
        ? { x: 0, y: 1, z: 0 }
        : { x: 0, y: 0, z: 1 };
  const v: IAutoMovieVector3 = cross(n, seed);
  return scale(v, 1 / length(v));
}
