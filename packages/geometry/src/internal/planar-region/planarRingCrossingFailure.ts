import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import { planarSegmentsMeet } from "../planar-intersection/planarSegmentsMeet";
import { neighbouringRingEdges } from "./neighbouringRingEdges";

/** Name the first pair of non-neighbouring edges of a ring that meet. */
export function planarRingCrossingFailure(
  ring: readonly IAutoMoviePlanarPoint[],
  label: string,
): string | null {
  for (let left: number = 0; left < ring.length; ++left)
    for (let right: number = left + 1; right < ring.length; ++right)
      if (
        neighbouringRingEdges(ring.length, left, right) === false &&
        planarSegmentsMeet(
          ring[left]!,
          ring[(left + 1) % ring.length]!,
          ring[right]!,
          ring[(right + 1) % ring.length]!,
        )
      )
        return `${label} crosses itself between edge ${left} and edge ${right}`;
  return null;
}
