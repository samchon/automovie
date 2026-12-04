import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";

/** Blend each coordinate without overflowing a convex interpolation of finite endpoints. */
export function blendVector(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  t: number,
): IAutoMovieVector3 {
  const difference: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(b, a);
  const result: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    a,
    AutoMovieEngineVector3.scale(difference, t),
  );
  if (t < 0 || t > 1) return result;
  return {
    x: recoverBlend(a.x, b.x, difference.x, result.x, t),
    y: recoverBlend(a.y, b.y, difference.y, result.y, t),
    z: recoverBlend(a.z, b.z, difference.z, result.z, t),
  };
}

// An overflowed difference of two finite values has opposite-sign endpoints.
function recoverBlend(
  from: number,
  to: number,
  difference: number,
  result: number,
  t: number,
): number {
  return Math.abs(difference) === Infinity &&
    Math.abs(from) !== Infinity &&
    Math.abs(to) !== Infinity
    ? (1 - t) * from + t * to
    : result;
}
