import type {
  IAutoMoviePlanarRegion,
  IAutoMovieVector2,
} from "@automovie/interface";

import { measurePlanarArea } from "../planar-area/measurePlanarArea";
import { combinePlanarRegions } from "../planar-region/combinePlanarRegions";
import { EnvironmentFault } from "./EnvironmentFault";
import type { ISlabCutResult } from "./ISlabCutResult";

const AREA_EPS: number = 1e-12;

/**
 * Evaluate the exact topological genus, removed volume and findings for one or
 * more cuts in a closed slab of uniform `thickness` (#8828).
 *
 * - A cut with `cutDepth < thickness` does not pass through: reports missing depth
 *   and leaves the slab whole (genus unchanged, 0 open edges).
 * - A through cut strictly inside `slabOuter` adds one handle (genus +1).
 * - Two disjoint interior cuts add two handles (genus +2).
 * - Two overlapping interior cuts merge into one hole (genus +1) with one overlap
 *   finding, keeping both cuts.
 * - A through cut crossing `slabOuter` creates a notch (genus unchanged, 0 open edges).
 */
export function measureSlabCuts(
  slabOuter: readonly IAutoMovieVector2[],
  thickness: number,
  cuts: readonly {
    readonly id: string;
    readonly ring: readonly IAutoMovieVector2[];
    readonly cutDepth?: number;
  }[],
  basePath: readonly (string | number)[] = [],
): ISlabCutResult {
  const faults: EnvironmentFault[] = [];
  const normalizedSlab: readonly IAutoMovieVector2[] =
    measurePlanarArea(slabOuter) >= 0 ? slabOuter : [...slabOuter].reverse();
  const baseRegion: IAutoMoviePlanarRegion = { outer: normalizedSlab };
  const initialArea: number = Math.abs(measurePlanarArea(normalizedSlab));

  if (!(thickness > 0) || initialArea <= AREA_EPS) {
    return {
      remaining: [baseRegion],
      genusDelta: 0,
      openEdges: 0,
      removedVolume: 0,
      holes: [],
      faults,
    };
  }

  const throughCuts: {
    readonly id: string;
    readonly region: IAutoMoviePlanarRegion;
  }[] = [];

  for (let i = 0; i < cuts.length; ++i) {
    const cut = cuts[i]!;
    const depth: number = cut.cutDepth ?? thickness;
    if (depth + 1e-12 < thickness) {
      const missingDepth: number = thickness - depth;
      faults.push(
        new EnvironmentFault(
          [...basePath, cut.id, "cutDepth"],
          `Cut "${cut.id}" ends inside the slab; missing ${missingDepth} m of depth`,
        ),
      );
      continue;
    }
    const normRing: readonly IAutoMovieVector2[] =
      measurePlanarArea(cut.ring) >= 0 ? cut.ring : [...cut.ring].reverse();
    if (Math.abs(measurePlanarArea(normRing)) <= AREA_EPS) continue;
    throughCuts.push({ id: cut.id, region: { outer: normRing } });
  }

  if (throughCuts.length === 0) {
    return {
      remaining: [baseRegion],
      genusDelta: 0,
      openEdges: 0,
      removedVolume: 0,
      holes: [],
      faults,
    };
  }

  // Detect overlapping through-cut pairs (report one finding per overlapping pair, keep both cuts).
  for (let i = 0; i < throughCuts.length; ++i) {
    for (let j = i + 1; j < throughCuts.length; ++j) {
      const inter = combinePlanarRegions(
        [throughCuts[i]!.region],
        [throughCuts[j]!.region],
        "intersection",
      );
      const common = inter.value?.length
        ? combinePlanarRegions(inter.value, [baseRegion], "intersection").value : [];
      const interArea = regionsArea(common ?? []);
      if (interArea > AREA_EPS) {
        faults.push(
          new EnvironmentFault(
            [...basePath, throughCuts[j]!.id],
            `Opening "${throughCuts[j]!.id}" overlaps "${throughCuts[i]!.id}" by ${interArea} m²; merged into one hole`,
          ),
        );
      }
    }
  }

  // Subtract all through cuts from the slab in one planar difference.
  const diff = combinePlanarRegions(
    [baseRegion],
    throughCuts.map((c) => c.region),
    "difference",
  );
  const remaining: readonly IAutoMoviePlanarRegion[] =
    diff.success && diff.value ? diff.value : [baseRegion];

  const remainingArea: number = regionsArea(remaining);
  const removedArea: number = Math.max(0, initialArea - remainingArea);
  const holes: readonly (readonly IAutoMovieVector2[])[] = remaining.flatMap(
    (piece) => piece.holes ?? [],
  );

  // Every interior hole of a closed extruded slab increases topological genus by exactly 1;
  // notches reshape the outer boundary without creating an interior hole, keeping genus unchanged.
  // Resulting closed prism boundary always has 0 open edges.
  return {
    remaining,
    genusDelta: holes.length,
    openEdges: 0,
    removedVolume: removedArea * thickness,
    holes,
    faults,
  };
}

function regionsArea(regions: readonly IAutoMoviePlanarRegion[]): number {
  let total: number = 0;
  for (const r of regions) {
    total += Math.abs(measurePlanarArea(r.outer));
    for (const hole of r.holes ?? []) {
      total -= Math.abs(measurePlanarArea(hole));
    }
  }
  return total;
}
