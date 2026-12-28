import type {
  AutoMoviePlanarRegionRule,
  IAutoMovieGeometryError,
  IAutoMoviePlanarRegion,
  IAutoMovieResult,
  IAutoMovieVector2,
} from "@automovie/interface";

import type { IRegionCorner } from "./IRegionCorner";
import { boundCoveredRegions } from "./boundCoveredRegions";
import { planarRegionFailure } from "./planarRegionFailure";

/**
 * Join, intersect or subtract two groups of planar regions.
 *
 * The regions of one group may overlap, touch along an edge or lie inside each
 * other; a group covers what any of its regions covers. A region covers a place
 * that its outer ring winds around an odd number of times and none of its holes
 * does, so one whose rings cross counts too.
 *
 * Returns separate regions that a triangulation or an extrusion takes, none
 * when nothing is left. Regions that touch in a corner stay apart, and a hole
 * may touch another ring in one. The first fault of each faulty region is told
 * beside them. Without a value the result has no bounds that can be named.
 */
export function combinePlanarRegions(
  first: readonly IAutoMoviePlanarRegion[],
  second: readonly IAutoMoviePlanarRegion[],
  rule: AutoMoviePlanarRegionRule,
  options?: {
    readonly skipInputAdmission?: boolean;
    readonly outAdmitted?: IRegionCorner[][][];
  },
): IAutoMovieResult<
  IAutoMoviePlanarRegion[],
  IAutoMovieGeometryError,
  IAutoMoviePlanarRegion[] | null
> {
  const errors: IAutoMovieGeometryError[] = [];
  if (!options?.skipInputAdmission) {
    for (const [name, group] of [
      ["first", first],
      ["second", second],
    ] as const)
      for (const [index, region] of group.entries()) {
        const failure = planarRegionFailure(region, `${name}[${index}]`);
        if (failure !== null) errors.push(...failure.errors);
      }
  }
  const regions: readonly IAutoMoviePlanarRegion[] = [...first, ...second];
  /** Where the rings of each region begin, the outer one first. */
  const starts: number[] = [];
  const rings: (readonly IAutoMovieVector2[])[] = [];
  for (const { outer, holes } of regions) {
    starts.push(rings.length);
    rings.push(outer, ...(holes ?? []));
  }
  const bounded: ReturnType<typeof boundCoveredRegions> = boundCoveredRegions(
    rings,
    [...rings.keys()],
    rings.length,
    (windings: readonly number[]): boolean => {
      const odd = (ring: number): boolean => windings[ring]! % 2 !== 0;
      const within = (start: number, index: number): boolean => {
        if (!odd(start)) return false;
        const end: number = starts[index + 1] ?? rings.length;
        for (let hole: number = start + 1; hole < end; ++hole)
          if (odd(hole)) return false;
        return true;
      };
      const one: boolean = starts.some((start, index) => index < first.length && within(start, index));
      const two: boolean = starts.some((start, index) => index >= first.length && within(start, index));
      return rule === "union"
        ? one || two
        : rule === "intersection"
          ? one && two
          : one && !two;
    },
    options?.outAdmitted,
  );
  if (!bounded.success) errors.push(...bounded.errors);
  return bounded.success && errors.length === 0
    ? bounded
    : { success: false, value: bounded.value, errors };
}
