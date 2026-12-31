import type {
  IAutoMovieEnvironmentLevel,
  IAutoMoviePlanarRegion,
} from "@automovie/interface";

import { sumDoubledArea } from "../planar-area/sumDoubledArea";
import { polygonInside } from "../planar-outline/polygonInside";
import { polygonsOverlap } from "../planar-outline/polygonsOverlap";
import { combinePlanarRegions } from "../planar-region/combinePlanarRegions";
import { planarRegionFailure } from "../planar-region/planarRegionFailure";
import { EnvironmentFault } from "./EnvironmentFault";

/** Assign each through-cut to one intact room face or roof plane, in declaration order. */
export function slabReleases(
  input: readonly IAutoMovieEnvironmentLevel.IRelease[],
  hosts: readonly IAutoMoviePlanarRegion[],
  excluded: readonly IAutoMoviePlanarRegion[],
  thickness: number,
  field: readonly string[],
  report: (fault: EnvironmentFault) => void,
) {
  type Piece = { id: string; outer: IAutoMoviePlanarRegion["outer"]; massKg: number | null };
  const cuts = new Map<IAutoMoviePlanarRegion, Piece[]>();
  const names = new Set<string>();
  for (const [index, piece] of input.entries()) {
    const path = [...field, "releases", index];
    const { id, outline, densityKgPerM3 } = piece;
    if (!id || names.has(id)) {
      report(new EnvironmentFault([...path, "id"], "Expected a unique nonempty slab piece id"));
      continue;
    }
    names.add(id);
    if ("thickness" in piece && piece.thickness !== thickness) {
      report(new EnvironmentFault([...path, "thickness"], "A slab piece must span the thickness of its host"));
      continue;
    }
    const region = { outer: [...(outline ?? [])] };
    const fault = planarRegionFailure(region, "slab piece " + id);
    if (fault) {
      report(new EnvironmentFault([...path, "outline"], fault.errors[0]!.reason));
      continue;
    }
    const massKg = densityKgPerM3 === undefined ? null :
      Math.abs(sumDoubledArea(outline, "x", "y")) / 2 * thickness * densityKgPerM3;
    // The product of area, thickness and density can overflow or vanish.
    if (massKg !== null && (massKg === Infinity || massKg <= 0)) {
      report(new EnvironmentFault([...path, "densityKgPerM3"], "Expected a finite positive piece mass"));
      continue;
    }
    const host = hosts.find((face) => {
      if (!polygonsOverlap(region.outer, face.outer)) return false;
      if (!face.holes?.length && polygonInside(region.outer, face.outer)) return true;
      // A hole, or an edge past the face by less than a weld, needs the area that remains outside.
      const outside = combinePlanarRegions([region], [face], "difference");
      return outside.success && !outside.value.length;
    });
    if (!host) {
      report(new EnvironmentFault([...path, "outline"], "Expected " + id + " inside one clear room face or roof plane"));
      continue;
    }
    const row = cuts.get(host) ?? [];
    // Rings that share no point share no area. Those that only touch are left to the areas.
    const near = [...excluded, ...row].filter((other) => polygonsOverlap(region.outer, other.outer));
    if (near.length) {
      const overlap = combinePlanarRegions([region], near, "intersection");
      if (!overlap.success || overlap.value.length) {
        report(new EnvironmentFault([...path, "outline"], "Slab piece " + id + " overlaps another cut"));
        continue;
      }
    }
    row.push({ id, ...region, massKg });
    cuts.set(host, row);
  }
  return cuts;
}
