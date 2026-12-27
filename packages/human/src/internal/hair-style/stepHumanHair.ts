import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Put a point of a hair at the length of its step from the point before it, on
 * the way to where it is.
 *
 * @param path Points, metres, changed in place.
 * @param at Offset of the point that moves.
 * @param step Length of the step, metres.
 */
export function stepHumanHair(
  path: Float64Array,
  at: number,
  step: number,
): void {
  const size: number = AutoMovieGeometryMath.hypot(
    path[at]! - path[at - 3]!, path[at + 1]! - path[at - 2]!, path[at + 2]! - path[at - 1]!,
  ) || 1;
  for (let axis: number = 0; axis < 3; ++axis)
    path[at +
      axis] =
      path[at - 3 +
      axis]! + step * (path[at +
      axis]! -
      path[at - 3 +
      axis]!) / size;
}
