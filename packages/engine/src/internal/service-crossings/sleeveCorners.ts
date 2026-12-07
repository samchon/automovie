import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import type { ISleeveCornersLocal } from "./ISleeveCornersLocal";

/**
 * The four corners of the square bounding a sleeve in its face's own frame.
 */
export function sleeveCorners(
  local: ISleeveCornersLocal,
  radius: number,
): IAutoMoviePlanarPoint[] {
  return [
    { x: local.x - radius, y: local.y - radius },
    { x: local.x + radius, y: local.y - radius },
    { x: local.x + radius, y: local.y + radius },
    { x: local.x - radius, y: local.y + radius },
  ];
}
