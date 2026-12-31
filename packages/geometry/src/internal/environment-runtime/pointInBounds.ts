import type { IAutoMovieVector3, IAutoMovieWorldBounds } from "@automovie/interface";

import { roundedBounds } from "./roundedBounds";

/** Whether a point lies in closed bounds, which reach out by the rounding of their own coordinates. */
export function pointInBounds({ x, y, z }: IAutoMovieVector3, bounds: IAutoMovieWorldBounds): boolean {
  const { min, max } = roundedBounds(bounds);
  return x >= min.x && x <= max.x && y >= min.y && y <= max.y && z >= min.z && z <= max.z;
}
