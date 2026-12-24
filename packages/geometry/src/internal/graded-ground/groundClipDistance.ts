import type { IAutoMovieHeightRule } from "@automovie/interface";

import { nestedCoordinateRounding } from "../scalar-arithmetic/nestedCoordinateRounding";

/**
 * Distance in metres within which two places of a ground are one, or a place
 * lies on a line.
 *
 * A corner of a ground comes from a border that was placed through nested
 * frames and is then cut by others. A cut at a slant of one in sixteen
 * multiplies the error of its lines by sixteen.
 */
export function groundClipDistance({
  x,
  z,
  width,
  depth,
}: IAutoMovieHeightRule.IExtent): number {
  return (
    16 *
    nestedCoordinateRounding(
      Math.max(
        Math.abs(x), Math.abs(z), Math.abs(x + width), Math.abs(z + depth),
      ),
    )
  );
}
