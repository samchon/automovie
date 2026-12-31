import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { hypotBinary64 } from "../../binary64/binary64Operations/hypotBinary64";
import { encloseSegmentDistance64 } from "../../loft/engineContourLoftCurves64/encloseSegmentDistance64";

/**
 * Enclose how far the farther inner control of a cubic lies from its finite chord.
 *
 * The lower bound can be negative. The upper bound is `Infinity` where a length exceeds
 * binary64.
 */
export function encloseChordDistance64(
  net: readonly AutoMovieVector3Tuple[],
): readonly [low: number, high: number] {
  const start: AutoMovieVector3Tuple = net[0]!;
  const end: AutoMovieVector3Tuple = net[3]!;
  const span: number = hypotBinary64(
    end[0] - start[0],
    end[1] - start[1],
    end[2] - start[2],
  );
  const first: readonly [number, number] = encloseSegmentDistance64(
    net[1]!,
    start,
    end,
    span,
  );
  const second: readonly [number, number] = encloseSegmentDistance64(
    net[2]!,
    start,
    end,
    span,
  );
  return [Math.max(first[0], second[0]), Math.max(first[1], second[1])];
}
