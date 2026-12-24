import { AutoMovieGeometryVector3 } from "@automovie/geometry";

import type { IRollingPair } from "./IRollingPair";

/** How far the farthest point of a round side is from the point about which it turns, metres. */
export function reachOf(
  { surface: { points, disc, radius } }: Pick<IRollingPair, "surface">,
): number {
  return Math.max(...points.map(AutoMovieGeometryVector3.length)) +
    radius +
    (disc?.radius ??
    0);
}
