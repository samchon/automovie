import type {
  IAutoMovieFormationReform,
  IAutoMoviePopulationPlacement,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPopulationPreparedLayouts } from "./IPopulationPreparedLayouts";
import { prepareFormationPositions } from "./prepareFormationPositions";

/**
 * Prepare where each member stands, at rest or on its way to another layout. A
 * member for which that layout has no place stays where it comes from.
 */
export function prepareFormationPlacement(
  population: IAutoMoviePopulationPlacement,
  world: (point: IAutoMovieVector3) => IAutoMovieVector3,
  prepared?: IPopulationPreparedLayouts,
): (
  slot: number,
  reform?: IAutoMovieFormationReform | null,
) => IAutoMovieVector3 {
  return prepareFormationPositions(population, world, prepared).rest;
}
