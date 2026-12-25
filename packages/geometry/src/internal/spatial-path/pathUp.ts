import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The guide of a path that declares none.
 *
 * +Y serves until the path starts nearly along it. Then the world axis that the
 * start leans least toward takes over, X before Z on a tie, as in three.js
 * 7817146 `src/extras/core/Curve.js:366-384`. The switch lies far from both, so
 * rounding never decides the frame.
 *
 * @reference [three.js](https://github.com/mrdoob/three.js): the first normal of a
 * curve
 * @param tangent Unit direction in which the path starts.
 */
export function pathUp(tangent: IAutoMovieVector3): IAutoMovieVector3 {
  if (Math.abs(tangent.y) <= 0.9) return { x: 0, y: 1, z: 0 };
  return Math.abs(tangent.x) <= Math.abs(tangent.z)
    ? { x: 1, y: 0, z: 0 }
    : { x: 0, y: 0, z: 1 };
}
