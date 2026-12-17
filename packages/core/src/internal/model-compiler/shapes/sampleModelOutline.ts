import type {
  IAutoMovieModelOutlinePoint,
  IAutoMovieProfilePoint,
} from "@automovie/interface";

import { sampleModelArc } from "./sampleModelArc";

/**
 * The corners of an outline, its arcs divided into theirs.
 *
 * @throws {Error} If an anchor is left among the points.
 */
export function sampleModelOutline(
  outline: readonly IAutoMovieModelOutlinePoint[],
): IAutoMovieProfilePoint[] {
  return outline.flatMap((point): IAutoMovieProfilePoint[] => {
    if ("center" in point) return sampleModelArc(point);
    if ("part" in point)
      throw new Error("its outline holds an anchor that is not placed");
    return [{ x: point.x, y: point.y }];
  });
}
