import type { IAutoMovieVector3 } from "@automovie/interface";

import { length } from "../vectors/vector3/length";

/*
 * Refuse an axis that is not unit length within `1e-6`.
 */
export function unitAxis(
  axis: IAutoMovieVector3,
  label: string,
): IAutoMovieVector3 {
  if (Math.abs(length(axis) - 1) > 1e-6)
    throw new Error(`${label} must be a unit vector`);
  return axis;
}
