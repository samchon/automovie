import type { IAutoMovieVector3 } from "@automovie/interface";

import { spatialDistance } from "./spatialDistance";

/**
 * Arc length from the first route point to each point, metres.
 */
export function cumulativeLengths(
  route: readonly IAutoMovieVector3[],
): number[] {
  const lengths: number[] = [0];
  for (let index: number = 1; index < route.length; ++index)
    lengths.push(
      lengths[index - 1]! + spatialDistance(route[index - 1]!, route[index]!),
    );
  return lengths;
}
