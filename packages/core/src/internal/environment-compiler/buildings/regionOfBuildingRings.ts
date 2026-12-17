import type {
  IAutoMovieGeometryError,
  IAutoMoviePlanarPoint,
  IAutoMovieRegionTriangulation,
  IAutoMovieResult,
} from "@automovie/interface";

import { triangulateRegion } from "../../planar-region/triangulateRegion";
import type { IEnvironmentFinding } from "../IEnvironmentFinding";

/**
 * The area inside an outer ring and outside its holes.
 *
 * @param rings The outer ring, then the holes.
 * @param axis Names the area in a finding.
 * @param report Takes a finding on rings that bound no such area.
 */
export function regionOfBuildingRings(
  rings: readonly (readonly IAutoMoviePlanarPoint[])[],
  axis: string,
  report: (finding: IEnvironmentFinding) => void,
): IAutoMovieRegionTriangulation | null {
  const region: IAutoMovieResult<
    IAutoMovieRegionTriangulation,
    IAutoMovieGeometryError,
    null
  > = triangulateRegion(rings[0]!, rings.slice(1), axis);
  if (region.success) return region.value;
  for (const error of region.errors)
    report({
      kind: "parameter",
      axis,
      value: error.value,
      reason: error.reason,
      fix: "leave the room more floor between its walls, its stairs and its holes",
      source: error,
    });
  return null;
}
