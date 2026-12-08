import type { IAutoMovieVector3 } from "@automovie/interface";

import {
  holdsBuiltRouteFloorPoint,
} from "../built-route-floor/holdsBuiltRouteFloorPoint";
import type { ILaterFloor } from "./ILaterFloor";

/**
 * The not-yet-available floor holding a plan point that opens first, ties
 * broken by surface id, or null when none holds it.
 */
export function earliest(
  later: readonly ILaterFloor[],
  point: IAutoMovieVector3,
): ILaterFloor | null {
  let best: ILaterFloor | null = null;
  for (const candidate of later)
    if (
      holdsBuiltRouteFloorPoint(candidate.floor, point) &&
      (best === null || candidate.availableFrom < best.availableFrom)
    )
      best = candidate;
  return best;
}
