import type {
  IAutoMoviePlacementSummary,
  IAutoMoviePopulationPlacement,
  IAutoMovieWorldSurface,
} from "@automovie/interface";

import { AutoMovieGeometryPopulationFormation } from "../../populationRuntime/AutoMovieGeometryPopulationFormation";
import { reachesFootprint } from "./reachesFootprint";
import { summarizeCompiledSlotRange } from "./summarizeCompiledSlotRange";

/**
 * The surfaces that can lie under a member, in declared order.
 *
 * They are chosen on the ground plan alone, by the box about the places without
 * any ground. The ground moves a member up and down and never sideways, so no
 * surface outside that box carries one, and a reader of the compiled record
 * needs no world beside it.
 */
export function groundPopulation(
  population: IAutoMoviePopulationPlacement,
  surfaces: readonly IAutoMovieWorldSurface[],
): IAutoMovieWorldSurface[] {
  if (surfaces.length === 0) return [];
  const { bounds }: IAutoMoviePlacementSummary = summarizeCompiledSlotRange(
    0,
    population.count,
    AutoMovieGeometryPopulationFormation.prepareFormationSlotPosition({
      ...population,
      ground: [],
    }),
  );
  return surfaces.filter(({ polygon }): boolean =>
    reachesFootprint(polygon, bounds, population.anchor),
  );
}
