import type { IAutoMovieVector2 } from "@automovie/interface";

import { planarCross } from "../planar-intersection/planarCross";

/**
 * Whether a ring turns one way at all of its corners.
 *
 * @param within How far rounding may have moved a coordinate, metres.
 */
export function convexRing(
  points: readonly IAutoMovieVector2[],
  within: number,
): boolean {
  let way: number = 0;
  for (const [i, a] of points.entries()) {
    const b: IAutoMovieVector2 = points[(i + 1) % points.length]!;
    const c: IAutoMovieVector2 = points[(i + 2) % points.length]!;
    const turn: number = planarCross(a, b, c);
    const spans: number =
      Math.abs(b.x - a.x) +
        Math.abs(b.y - a.y) +
        Math.abs(c.x - a.x) +
        Math.abs(c.y - a.y);
    // Both ends of a difference may be off, and the product is off by that times the other.
    if (Math.abs(turn) <= 2 * within * spans) continue;
    if (turn * way < 0) return false;
    way = Math.sign(turn);
  }
  return true;
}
