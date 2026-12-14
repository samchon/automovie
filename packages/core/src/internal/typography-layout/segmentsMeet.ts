import type { AutoMovieVector2Tuple } from "@automovie/interface";

import { orient } from "./orient";
import { within } from "./within";

/*
 * Whether two closed segments share any point, by orientation signs.
 */
export function segmentsMeet(
  p1: AutoMovieVector2Tuple,
  p2: AutoMovieVector2Tuple,
  q1: AutoMovieVector2Tuple,
  q2: AutoMovieVector2Tuple,
): boolean {
  const o1: number = orient(p1, p2, q1);
  const o2: number = orient(p1, p2, q2);
  const o3: number = orient(q1, q2, p1);
  const o4: number = orient(q1, q2, p2);
  if (o1 * o2 < 0 && o3 * o4 < 0) return true;
  return (
    (o1 === 0 && within(p1, p2, q1)) ||
    (o2 === 0 && within(p1, p2, q2)) ||
    (o3 === 0 && within(q1, q2, p1)) ||
    (o4 === 0 && within(q1, q2, p2))
  );
}
