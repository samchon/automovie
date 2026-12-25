import type {
  IAutoMovieGeometryError,
  IAutoMoviePlanarRegion,
} from "@automovie/interface";

import { measureDoubledPlanarArea } from "../planar-area/measureDoubledPlanarArea";
import { combinePlanarRegions } from "./combinePlanarRegions";

/**
 * Cut openings out of one region: a wall and its windows, doors and niches.
 *
 * An opening may cross or lie on the edge of the region, and openings may touch
 * or overlap. Returns the parts that stand, each ready to extrude, and one
 * warning for each two openings that share an area. A shared edge or corner is
 * no overlap. Where a ring crosses itself or another one, the parts stand beside
 * its fault, and overlaps are not looked for.
 */
export function subtractPlanarRegions(
  region: IAutoMoviePlanarRegion,
  openings: readonly IAutoMoviePlanarRegion[],
): ReturnType<typeof combinePlanarRegions> {
  const cut: ReturnType<typeof combinePlanarRegions> = combinePlanarRegions(
    [region],
    openings,
    "difference",
  );
  if (!cut.success) return cut;
  const warnings: IAutoMovieGeometryError[] = [];
  for (const [later, opening] of openings.entries())
    for (let earlier: number = 0; earlier < later; ++earlier) {
      if (!spansMeet(openings[earlier]!, opening)) continue;
      const shared: ReturnType<typeof combinePlanarRegions> =
        combinePlanarRegions([openings[earlier]!], [opening], "intersection");
      // A shared area that cannot be bounded is an area too.
      const area: number | null = shared.success
        ? shared.value.reduce(
            (sum: number, part: IAutoMoviePlanarRegion): number =>
              sum + regionArea(part),
            0,
          )
        : null;
      if (area === 0) continue;
      warnings.push({
        domain: "geometry",
        kind: "mesh",
        severity: "warning",
        path: `$input.openings[${later}]`,
        value: { overlaps: earlier, area },
        expected: "Openings that share at most an edge or a corner.",
        reason: `Openings ${earlier} and ${later} overlap and are cut as one.`,
        fix: "Move or shrink one of the two, or leave them when one joined opening is meant.",
      });
    }
  return warnings.length === 0 ? cut : { ...cut, warnings };
}

/** Whether the extents of two openings overlap along both axes. */
function spansMeet(
  a: IAutoMoviePlanarRegion,
  b: IAutoMoviePlanarRegion,
): boolean {
  return (["x", "y"] as const).every((axis): boolean => {
    const [one, two]: number[][] = [a, b].map(({ outer }): number[] =>
      outer.map((corner): number => corner[axis]),
    );
    return (
      Math.min(...one!) < Math.max(...two!) &&
      Math.min(...two!) < Math.max(...one!)
    );
  });
}

/** Area of a region without its holes, in square metres. */
function regionArea({ outer, holes }: IAutoMoviePlanarRegion): number {
  return (holes ?? []).reduce(
    (rest: number, hole): number =>
      rest - Math.abs(measureDoubledPlanarArea(hole)) / 2,
    Math.abs(measureDoubledPlanarArea(outer)) / 2,
  );
}
