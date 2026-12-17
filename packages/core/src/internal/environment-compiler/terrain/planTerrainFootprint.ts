import type {
  IAutoMovieGeometryError,
  IAutoMoviePlanarPoint,
  IAutoMovieRegionTriangulation,
  IAutoMovieResult,
} from "@automovie/interface";

import { triangulateRegion } from "../../planar-region/triangulateRegion";
import type { IEnvironmentFinding } from "../IEnvironmentFinding";
import type { IEnvironmentFootprint } from "../IEnvironmentFootprint";
import type { ITerrainArea } from "./ITerrainArea";
import { planTerrainArea } from "./planTerrainArea";

/**
 * The parts of an entry's plan as areas of the ground.
 *
 * @returns The areas, or `null` after a finding on a ring that crosses itself.
 */
export function planTerrainFootprint(
  footprint: IEnvironmentFootprint,
  path: string,
  report: (finding: IEnvironmentFinding) => void,
): ITerrainArea[] | null {
  const areas: ITerrainArea[] = [];
  for (const ring of footprint.rings) {
    const region: IAutoMovieResult<
      IAutoMovieRegionTriangulation,
      IAutoMovieGeometryError,
      null
    > = triangulateRegion(ring as readonly IAutoMoviePlanarPoint[], [], path);
    if (region.success) areas.push(planTerrainArea(region.value));
    else
      for (const error of region.errors)
        report({
          kind: "site",
          axis: path,
          value: error.value,
          reason: error.reason,
          fix: "level the ground by a stated outline",
          source: error,
        });
  }
  return areas.length === footprint.rings.length ? areas : null;
}
