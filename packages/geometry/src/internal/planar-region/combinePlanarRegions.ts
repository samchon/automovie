import type {
  AutoMoviePlanarRegionRule,
  IAutoMovieGeometryError,
  IAutoMoviePlanarRegion,
  IAutoMovieResult,
  IAutoMovieVector2,
} from "@automovie/interface";

import { boundCoveredRegions } from "./boundCoveredRegions";
import { planarRegionFailure } from "./planarRegionFailure";

/**
 * Join, intersect or subtract two groups of planar regions.
 *
 * The regions of one group may overlap, touch along an edge or lie inside each
 * other; a group covers what any of its regions covers.
 *
 * Returns separate regions that a triangulation or an extrusion takes, none
 * when nothing is left. Regions that touch in a corner stay apart, and a hole
 * may touch another ring in one.
 */
export function combinePlanarRegions(
  first: readonly IAutoMoviePlanarRegion[],
  second: readonly IAutoMoviePlanarRegion[],
  rule: AutoMoviePlanarRegionRule,
): IAutoMovieResult<IAutoMoviePlanarRegion[], IAutoMovieGeometryError, null> {
  for (const [name, group] of [
    ["first", first],
    ["second", second],
  ] as const)
    for (const [index, region] of group.entries()) {
      const failure = planarRegionFailure(region, `${name}[${index}]`);
      if (failure !== null) return failure;
    }
  const regions: readonly IAutoMoviePlanarRegion[] = [...first, ...second];
  const owners: number[] = [];
  const rings: (readonly IAutoMovieVector2[])[] = [];
  for (const [index, region] of regions.entries())
    for (const ring of [region.outer, ...(region.holes ?? [])]) {
      owners.push(index);
      rings.push(ring);
    }
  // A place lies in a region when its rings wind around it an odd number of times.
  const odd = (winding: number): boolean => winding % 2 !== 0;
  return boundCoveredRegions(
    rings,
    owners,
    regions.length,
    (windings: readonly number[]): boolean => {
      const one: boolean = windings.slice(0, first.length).some(odd);
      const two: boolean = windings.slice(first.length).some(odd);
      return rule === "union"
        ? one || two
        : rule === "intersection"
          ? one && two
          : one && !two;
    },
  );
}
