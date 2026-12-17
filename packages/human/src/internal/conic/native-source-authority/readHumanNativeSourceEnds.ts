import type { IAutoMovieViewPart } from "@automovie/interface";

import type { IHumanNativeSourceEnds } from "./IHumanNativeSourceEnds";

/**
 * Actual radial closure ownership for every scalar source.
 */
export function readHumanNativeSourceEnds(
  part: IAutoMovieViewPart,
): IHumanNativeSourceEnds {
  return {
    ...(part.pole === "bottom" || part.pole === "both"
      ? { bottom: part.stations[0]! }
      : {}),
    ...(part.pole === "top" || part.pole === "both"
      ? { top: part.stations.at(-1)! }
      : {}),
  };
}
