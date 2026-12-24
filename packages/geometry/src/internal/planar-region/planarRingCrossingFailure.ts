import type { IAutoMovieVector2 } from "@automovie/interface";

import { planarRounding } from "../planar-area/planarRounding";
import { segmentsMeet } from "../planar-outline/segmentsMeet";
import { neighbouringRingEdges } from "./neighbouringRingEdges";

/** Name the first pair of non-neighbouring edges of a ring that meet. */
export function planarRingCrossingFailure(
  ring: readonly IAutoMovieVector2[],
  label: string,
): string | null {
  const rounding: number = planarRounding(ring, "x", "y");
  for (let left: number = 0; left < ring.length; ++left)
    for (let right: number = left + 1; right < ring.length; ++right)
      if (
        neighbouringRingEdges(ring.length, left, right) === false &&
        segmentsMeet(
          ring[left]!,
          ring[(left + 1) % ring.length]!,
          ring[right]!,
          ring[(right + 1) % ring.length]!,
          rounding,
        ) !== null
      )
        return `${label} crosses itself between edge ${left} and edge ${right}`;
  return null;
}
