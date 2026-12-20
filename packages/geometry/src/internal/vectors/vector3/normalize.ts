import type { IAutoMovieVector3 } from "@automovie/interface";

import { create } from "./create";
import { length } from "./length";
import { normalizationScale } from "./normalizationScale";
import { scale } from "./scale";

/**
 * Scale a vector to unit length, or return a fresh zero vector for a zero
 * input.
 *
 * Divides extreme components by the largest one first, so subnormal and huge
 * vectors keep their direction.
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
