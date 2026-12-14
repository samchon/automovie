import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IPathCubic as ICatmullRomSegmentPathCubic } from "./IPathCubic";

/**
 * The straight segment from `b` to `c`.
 */
export function straightSegment(
  b: IAutoMovieVector3,
  c: IAutoMovieVector3,
): ICatmullRomSegmentPathCubic {
  return {
    x: [b.x, c.x - b.x, 0, 0],
    y: [b.y, c.y - b.y, 0, 0],
    z: [b.z, c.z - b.z, 0, 0],
  };
}
