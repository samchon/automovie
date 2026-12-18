import type {
  IAutoMoviePlanarPoint,
  IAutoMoviePlanarRegion,
  IAutoMovieRegionTriangulation,
} from "@automovie/interface";

import { subtractPolygons } from "../../polygon-clipping/subtractPolygons";
import type { IEnvironmentFinding } from "../IEnvironmentFinding";
import { regionOfBuildingRings } from "./regionOfBuildingRings";

/**
 * What the flights through a floor leave of it. A flight in the middle leaves a
 * hole, one against a wall a notch, and one from wall to wall several areas.
 *
 * @param rings The floor's outer ring, then its holes.
 * @param cuts What the flights take.
 * @param axis Names the floor in a finding.
 * @param report Takes the findings.
 * @returns The areas, or null when one is refused.
 */
export function cutBuildingFloor(
  rings: readonly (readonly IAutoMoviePlanarPoint[])[],
  cuts: readonly (readonly IAutoMoviePlanarPoint[])[],
  axis: string,
  report: (finding: IEnvironmentFinding) => void,
): IAutoMovieRegionTriangulation[] | null {
  const [outer, ...holes] = rings;
  const regions: IAutoMoviePlanarRegion[] =
    cuts.length === 0
      ? [{ outer: outer!, holes }]
      : subtractPolygons([outer!], [...holes, ...cuts]);
  if (regions.length === 0) {
    report({
      kind: "parameter",
      axis,
      value: cuts.length,
      reason: "the flights leave nothing of the floor",
      fix: "make the room larger or its flights narrower",
    });
    return null;
  }
  const areas: (IAutoMovieRegionTriangulation | null)[] = regions.map(
    (region): IAutoMovieRegionTriangulation | null =>
      regionOfBuildingRings(
        [region.outer, ...(region.holes ?? [])],
        axis,
        report,
      ),
  );
  return areas.every((area) => area !== null) ? areas : null;
}
