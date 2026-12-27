import type { IAutoMovieHeightRule } from "@automovie/interface";

import { nestedCoordinateRounding } from "../scalar-arithmetic/nestedCoordinateRounding";
import { prepareGroundAxes } from "./prepareGroundAxes";

/**
 * Distance in metres within which two places of a ground are one, or a place
 * lies on a line.
 *
 * A corner of a ground comes from a border that was placed through nested
 * frames and is then cut by others. A cut at a slant of one in sixteen
 * multiplies the error of its lines by sixteen.
 */
export function groundClipDistance(
  extent: IAutoMovieHeightRule.IExtent,
): number {
  const { along, width, depth } = extent;
  const { world } = prepareGroundAxes(extent, along);
  return 16 * nestedCoordinateRounding(
    [world(0, 0), world(width, 0), world(width, depth), world(0, depth)]
      .reduce((most, { x, z }) => Math.max(most, Math.abs(x), Math.abs(z)), 0),
  );
}
