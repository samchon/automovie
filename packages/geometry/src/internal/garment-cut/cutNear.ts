import type { IAutoMovieGarmentPanel } from "@automovie/interface";

import { weldDistance } from "../mesh-topology/weldDistance";
import { cutLength } from "./cutLength";

/**
 * Metres within which two stations of a pattern share one vertex.
 *
 * Every place on the cloth comes from coordinates and from sums of run lengths.
 * None is larger than the whole outline and the farthest coordinate together, so
 * their rounding follows from the pattern's own size. A drawn line can pass its
 * vertex by this much and is itself placed as well, so it meets a station within
 * twice the distance.
 */
export function cutNear(
  panels: readonly Pick<IAutoMovieGarmentPanel, "edges">[],
): number {
  let length: number = 0;
  let reach: number = 0;
  for (const { edges } of panels)
    for (const { points } of edges) {
      length += cutLength(points);
      for (const { x, y } of points)
        reach =
        Math.max(reach, Math.abs(x), Math.abs(y));
    }
  return weldDistance(length + reach);
}
