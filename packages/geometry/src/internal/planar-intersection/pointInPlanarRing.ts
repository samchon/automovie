import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import { edgeCrossesRay } from "./edgeCrossesRay";

export function pointInPlanarRing(
  point: IAutoMoviePlanarPoint,
  ring: readonly IAutoMoviePlanarPoint[],
): boolean {
  let inside: boolean = false;
  for (let index: number = 0; index < ring.length; ++index) {
    const from: IAutoMoviePlanarPoint = ring[index]!;
    const to: IAutoMoviePlanarPoint = ring[(index + 1) % ring.length]!;
    if (edgeCrossesRay(from.x, from.y, to.x, to.y, point.x, point.y))
      inside = !inside;
  }
  return inside;
}
