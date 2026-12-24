import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Cubic controls of a quarter circle in the plane of constant y.
 *
 * Handles of 4 (sqrt 2 - 1) / 3 of the radius meet the circle at both ends and
 * at 45 degrees. In between the cubic lies outside it by at most 2.73e-4 of the
 * radius.
 */
export function quarterArcSpan(
  radius: number,
  y: number = 0,
  quadrant: 0 | 1 | 2 | 3 = 0,
): [AutoMovieVector3Tuple, AutoMovieVector3Tuple, AutoMovieVector3Tuple, AutoMovieVector3Tuple] {
  const handle: number = (4 / 3) * (Math.SQRT2 - 1);
  const [c, s] = ([[1, 0], [0, 1], [-1, 0], [0, -1]] as const)[quadrant];
  const at = (along: number, across: number): AutoMovieVector3Tuple => [
    radius * (c * along - s * across),
    y,
    radius * (s * along + c * across),
  ];
  return [at(1, 0), at(1, handle), at(handle, 1), at(0, 1)];
}
