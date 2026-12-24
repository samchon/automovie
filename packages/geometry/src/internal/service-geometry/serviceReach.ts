import type { IAutoMovieServiceSegment } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";

/** The greatest distance of a run's surface from its centre line on a straight stretch, metres. */
export function serviceReach(segment: IAutoMovieServiceSegment): number {
  if ("radius" in segment) return segment.radius;
  return segment.profile.outline.reduce(
    (most, { x, y }) => Math.max(most, hypotBinary64(x, y)),
    0,
  );
}
