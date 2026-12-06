import type { IAutoMovieProfilePoint } from "@automovie/interface";

import type { IAutoMovieArchetypeEnvironmentBuildingPoint } from "../../environments/IAutoMovieArchetypeEnvironmentBuildingPoint";

/**
 * Map local XZ metres to planar XY metres for triangulation.
 */
export function buildingPlanPoint(
  point: IAutoMovieArchetypeEnvironmentBuildingPoint,
): IAutoMovieProfilePoint {
  return { x: point.x, y: point.z };
}
