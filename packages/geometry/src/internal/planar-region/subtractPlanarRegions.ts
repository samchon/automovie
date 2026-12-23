import type {
  IAutoMovieGeometryError,
  IAutoMoviePlanarRegion,
  IAutoMovieResult,
} from "@automovie/interface";

import { combinePlanarRegions } from "./combinePlanarRegions";

/**
 * Cut openings out of one region: a wall and its windows, doors and niches.
 *
 * An opening may cross or lie on the edge of the region, and openings may touch
 * or overlap. Returns the parts that stand, each ready to extrude.
 */
export function subtractPlanarRegions(
  region: IAutoMoviePlanarRegion,
  openings: readonly IAutoMoviePlanarRegion[],
): IAutoMovieResult<IAutoMoviePlanarRegion[], IAutoMovieGeometryError, null> {
  return combinePlanarRegions([region], openings, "difference");
}
