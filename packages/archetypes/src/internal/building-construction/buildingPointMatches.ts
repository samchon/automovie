import type { IAutoMovieProfilePoint } from "@automovie/interface";

import type { IAutoMovieArchetypeEnvironmentBuildingPoint } from "../../environments/IAutoMovieArchetypeEnvironmentBuildingPoint";

/**
 * Check whether an authored endpoint exactly names the already-admitted wall
 * endpoint.
 */
export function buildingPointMatches(
  point: IAutoMovieProfilePoint,
  pair: IAutoMovieArchetypeEnvironmentBuildingPoint,
): boolean {
  return point.x === pair.x && point.y === pair.z;
}
