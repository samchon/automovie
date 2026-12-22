import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ITravelGap } from "./ITravelGap";

/**
 * Find the stretch of a route that goes from one side of a gap to the other.
 *
 * @param points The start and the places that the route goes through.
 * @returns The stretch's end among the points and the metres that the gap adds to
 *   the route, the least of all stretches. `undefined` where the route stays on
 *   one side.
 */
export function findGapCrossing(
  points: readonly IAutoMovieVector3[], { middle, axis }: Pick<ITravelGap, "middle" | "axis">,
): { to: number; detour: number } | undefined {
  let best: { to: number; detour: number } | undefined;
  for (let to: number = 1; to < points.length; ++to) {
    const a: IAutoMovieVector3 = points[to - 1]!, b: IAutoMovieVector3 = points[to]!;
    if (V.dot(V.subtract(a, middle), axis) * V.dot(V.subtract(b, middle), axis) >= 0) continue;
    const detour: number = V.horizontalDistance(a, middle) + V.horizontalDistance(middle, b) - V.horizontalDistance(a, b);
    if (!best || detour < best.detour) best = { to, detour };
  }
  return best;
}
