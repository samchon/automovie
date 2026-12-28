import type { IAutoMoviePopulationPlacement } from "@automovie/interface";

import type { IPopulationPreparedLayouts } from "./IPopulationPreparedLayouts";
import type { PopulationPointReader } from "./PopulationPointReader";
import { prepareBlockPoint } from "./prepareBlockPoint";
import { prepareLocalPopulationPoint } from "./prepareLocalPopulationPoint";

/** Prepare the places that a population is designed with, by blocks or one layout. */
export function prepareDesignedPoint(
  population: IAutoMoviePopulationPlacement,
  prepared?: IPopulationPreparedLayouts,
): PopulationPointReader {
  const { blocks, layout } = population;
  return blocks === undefined || blocks.length === 0
    ? prepareLocalPopulationPoint(population, layout, undefined, prepared)
    : prepareBlockPoint(population, blocks, prepared);
}
