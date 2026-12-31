import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { hypotBinary64 } from "../../binary64/binary64Operations/hypotBinary64";
import { encloseSegmentDistance64 } from "./encloseSegmentDistance64";

/**
 * Tell whether a cubic stays within a distance of its chord.
 *
 * The distance to a segment is convex, so a point of the cubic lies no farther than the
 * distances of the inner controls weighted by their Bernstein weights. Those add up to
 * `3 t (1 - t)`, at most three quarters.
 */
export function keepsChord(
  net: readonly AutoMovieVector3Tuple[],
  limit: number,
): boolean {
  const start: AutoMovieVector3Tuple = net[0]!;
  const end: AutoMovieVector3Tuple = net[3]!;
  const span: number = hypotBinary64(
    end[0] - start[0],
    end[1] - start[1],
    end[2] - start[2],
  );
  return holds(net[1]!) && holds(net[2]!);

  function holds(control: AutoMovieVector3Tuple): boolean {
    return 0.75 * encloseSegmentDistance64(control, start, end, span)[1] <= limit;
  }
}
