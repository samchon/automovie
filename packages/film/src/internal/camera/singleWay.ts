import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ISingleGate } from "./ISingleGate";
import { spreadOf } from "./spreadOf";

/**
 * Metres that a camera placed by `fitSingle` travels at most over a span, while
 * no framed point travels more than `way` at an even limit of speed.
 *
 * The rotation is constant, so the rate of the fit follows from the rates of the
 * points. The depth is the difference of two limiting points over the difference
 * of the edges' slopes, and the height is that of one edge at this depth. The
 * sideways place is the root at which the two outermost slopes lie `e` on either
 * side of the column. Subtracting both columns gives
 * `e (a + b) = (x_b - x_a) - c (b - a)` with the distances `a` and `b`, and the
 * derivative of the root is a mean of `x' - slope distance'` over both points.
 *
 * @param points Framed points in the world in the middle of the span.
 * @param position The camera fitted to them.
 * @returns Infinity when the camera could come nearer to a point than the near
 *   plane, so that a shorter span is needed.
 */
export function singleWay(
  points: readonly IAutoMovieVector3[],
  position: IAutoMovieVector3,
  gate: ISingleGate,
  near: number,
  way: number,
): number {
  if (way === 0) return 0;
  const { inverse, upper, lower, centre } = gate;
  const top: number = Math.hypot(1, upper);
  const depth: number = way * (top + Math.hypot(1, lower)) / (upper - lower);
  const height: number = way * top + Math.abs(upper) * depth;
  const distance: number = Math.min(...points.map((point): number =>
    AutoMovieGeometryQuaternion.rotateVector(inverse, AutoMovieGeometryVector3.subtract(position, point)).z)) - (depth +
      way) / 2;
  if (distance < near) return Infinity;
  const slope: number = (spreadOf(points) +
    way) * Math.hypot(1, centre) /
    (2 *
    distance);
  const side: number = way + (Math.abs(centre) + slope) * (depth + way);
  return Math.hypot(side, height, depth);
}
