import type { IAutoMovieVector3 } from "@automovie/interface";

import { AXIS_EPSILON } from "../built-environment-validation/AXIS_EPSILON";

/*
 * Normalize an axis longer than the threshold; otherwise return it unchanged.
 */
export function unit(value: IAutoMovieVector3): IAutoMovieVector3 {
  const length: number = Math.hypot(value.x, value.y, value.z);
  if (length <= AXIS_EPSILON) return value;
  return { x: value.x / length, y: value.y / length, z: value.z / length };
}
