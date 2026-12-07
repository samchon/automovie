import type { IAutoMovieModelPart } from "@automovie/interface";

import { endpointEquineLunge } from "./endpointEquineLunge";

/**
 * Half the hooves' lateral spacing at rest, metres: the fore pair's.
 * @param parts The resting model's parts.
 * @returns Half the fore track width.
 */
export function halfTrackEquineLunge(
  parts: readonly IAutoMovieModelPart[],
): number {
  return (
    Math.abs(
      endpointEquineLunge(parts, "leftFore").x -
        endpointEquineLunge(parts, "rightFore").x,
    ) / 2
  );
}
