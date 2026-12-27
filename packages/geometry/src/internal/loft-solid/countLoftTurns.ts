import type {
  AutoMovieVector3Tuple,
  IAutoMovieVector3,
} from "@automovie/interface";

import { cbrtBinary64, hypotBinary64 } from "../binary64/binary64Operations";
import { roundSegments } from "../model-form/roundSegments";
import { angleBetween } from "../vectors/vector3/angleBetween";

/**
 * Minimum sampling of one cubic, independent of the chord-length budget.
 *
 * Compare the two end tangents with the middle one so an inflection cannot
 * hide both turns. Each tangent belongs to this interval alone, excluding
 * a stated corner. A collapse of the transverse line does not remove this one.
 *
 * For second derivatives A and B at the ends, subtract the quadratic of mean
 * bend through the same ends. The remainder is
 * h² (B - A) t (1 - t) (1 - 2t) / 12, at most h² |B - A| sqrt(3) / 216.
 * Splitting into n reduces this term by n³. Share the loft reading's error
 * between both directions. This bounds the cubic term, not the final distance
 * over a twisted face or the error of its interpolated normal.
 */
export function countLoftTurns(
  a: AutoMovieVector3Tuple,
  b: AutoMovieVector3Tuple,
  start: AutoMovieVector3Tuple,
  end: AutoMovieVector3Tuple,
  h: number,
  allowance: number,
): number {
  const square = h * h;
  const tangent = (left: number, right: number): IAutoMovieVector3 => {
    const axis = (i: number) => b[i]! - a[i]! +
      square * (left * start[i]! +
      right * end[i]!);
    return { x: axis(0), y: axis(1), z: axis(2) };
  };
  const mid = tangent(1 / 24, -1 / 24);
  const turn = angleBetween(tangent(-1 / 3, -1 / 6), mid) +
    angleBetween(mid, tangent(1 / 6, 1 / 3));
  const difference = hypotBinary64(
    start[0] - end[0],
    start[1] - end[1],
    start[2] - end[2],
  );
  const bow = square * difference * (Math.sqrt(3) / 216);
  return Math.max(
    roundSegments(0, turn * (180 / Math.PI)),
    Math.ceil(cbrtBinary64(bow / allowance)),
  );
}
