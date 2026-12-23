import type { AutoMovieVector2Tuple } from "@automovie/interface";

import { orient2d } from "../convex-hull/hullQueries/orient2d";

/**
 * Whether two closed segments share any point, by orientation signs.
 *
 * No tolerance applies: an end touches only when its orientation is zero.
 * `segmentsTouch` allows for rounded coordinates.
 */
export function tupleSegmentsMeet(
  a: Readonly<AutoMovieVector2Tuple>,
  b: Readonly<AutoMovieVector2Tuple>,
  c: Readonly<AutoMovieVector2Tuple>,
  d: Readonly<AutoMovieVector2Tuple>,
): boolean {
  const atA: number = Math.sign(orient2d(c, d, a));
  const atB: number = Math.sign(orient2d(c, d, b));
  const atC: number = Math.sign(orient2d(a, b, c));
  const atD: number = Math.sign(orient2d(a, b, d));
  if (atA * atB < 0 && atC * atD < 0) return true;
  return (
    (atA === 0 && within(c, d, a)) ||
    (atB === 0 && within(c, d, b)) ||
    (atC === 0 && within(a, b, c)) ||
    (atD === 0 && within(a, b, d))
  );
}

/** Whether `point`, collinear with `a` and `b`, lies between them. */
function within(
  a: Readonly<AutoMovieVector2Tuple>,
  b: Readonly<AutoMovieVector2Tuple>,
  point: Readonly<AutoMovieVector2Tuple>,
): boolean {
  return (
    Math.min(a[0], b[0]) <= point[0] &&
    point[0] <= Math.max(a[0], b[0]) &&
    Math.min(a[1], b[1]) <= point[1] &&
    point[1] <= Math.max(a[1], b[1])
  );
}
