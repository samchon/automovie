import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IBuiltRouteFloor } from "./IBuiltRouteFloor";
import { searchBuiltRouteFloor } from "./searchBuiltRouteFloor";

/** Approach a requested point within the reached floor's clearance limits. */
export function builtRouteFloorApproach(
  floor: IBuiltRouteFloor,
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
): IAutoMovieVector3[] {
  return searchBuiltRouteFloor(floor, from, to, true) ?? [from];
}
