import type {
  IAutoMovieFormationBounds,
  IAutoMovieGroundQueryPoint,
  IAutoMovieWorldSurface,
} from "@automovie/interface";

import { prepareFootprintReach } from "./prepareFootprintReach";

/** Keep the ground of the anchor as well as that of the occupied places. */
export function reachesFootprint(
  polygon: IAutoMovieWorldSurface["polygon"],
  bounds: IAutoMovieFormationBounds,
  anchor?: IAutoMovieGroundQueryPoint,
): boolean {
  const touches = prepareFootprintReach(polygon);
  return touches(bounds.min, bounds.max) ||
    (anchor !== undefined && touches(anchor, anchor));
}
