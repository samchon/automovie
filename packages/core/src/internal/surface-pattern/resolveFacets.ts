import type {
  IAutoMoviePatternFacet,
  IAutoMoviePatternZoneQuantities,
  IAutoMovieSurfacePatternResult,
} from "@automovie/interface";

import type { IResolvedPanel } from "./IResolvedPanel";
import { resolvePanel } from "./resolvePanel";

/*
 * Index each declared quantity zone's facet, including zones with no survivors.
 */
export function resolveFacets(
  result: IAutoMovieSurfacePatternResult,
  facets: readonly IAutoMoviePatternFacet[],
): Map<string, IResolvedPanel> {
  const zones: Set<string> = new Set(
    result.quantities.zones.map(
      (one: IAutoMoviePatternZoneQuantities): string => one.zone,
    ),
  );
  const panels: Map<string, IResolvedPanel> = new Map();
  for (const facet of facets) {
    if (!zones.has(facet.zone))
      throw new Error(
        `pattern facet names zone "${facet.zone}", which pattern "${result.id}" did not lay`,
      );
    if (panels.has(facet.zone))
      throw new Error(`pattern facet zone "${facet.zone}" must be unique`);
    panels.set(
      facet.zone,
      resolvePanel(
        facet.anchor,
        facet.frame,
        `pattern facet "${facet.zone}" frame`,
      ),
    );
  }
  return panels;
}
