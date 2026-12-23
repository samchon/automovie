import type { IAutoMovieVector2 } from "@automovie/interface";

import { edgeCrossesRay } from "./edgeCrossesRay";

export function pointInPlanarRing(
  point: IAutoMovieVector2,
  ring: readonly IAutoMovieVector2[],
): boolean {
  let inside: boolean = false;
  for (let index: number = 0; index < ring.length; ++index) {
    const from: IAutoMovieVector2 = ring[index]!;
    const to: IAutoMovieVector2 = ring[(index + 1) % ring.length]!;
    if (edgeCrossesRay(from.x, from.y, to.x, to.y, point.x, point.y))
      inside = !inside;
  }
  return inside;
}
