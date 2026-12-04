import { normalizationScale } from "./normalizationScale";
import { length } from "./length";
import { create } from "./create";
import { scale } from "./scale";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Return a unit vector in the same direction, or a fresh zero vector for a
 * zero input.
 *
 * For an extreme finite magnitude, divide coordinates by the largest absolute
 * component before measuring the norm. This retains direction when the
 * original norm is subnormal or too large to represent. Callers admit
 * coordinates where their model requires them.
 */
export function normalize(a: IAutoMovieVector3): IAutoMovieVector3 {
  const divisor: number = normalizationScale(a);
  const value: IAutoMovieVector3 =
    divisor === 0
      ? a
      : { x: a.x / divisor, y: a.y / divisor, z: a.z / divisor };
  const len: number = length(value);
  return len === 0 ? create(0, 0, 0) : scale(value, 1 / len);
}
