import type { IAutoMoviePopulationPlacement } from "@automovie/interface";

import type { IPopulationPreparedLayouts } from "./IPopulationPreparedLayouts";
import type { PopulationPointReader } from "./PopulationPointReader";
import { prepareBlockSlots } from "./prepareBlockSlots";
import { prepareLocalPopulationPoint } from "./prepareLocalPopulationPoint";

/**
 * Prepare the places of a population laid in blocks: each by its block's own
 * layout, count and seed (the population's when absent), turned and moved with
 * the block.
 */
export function prepareBlockPoint(
  population: IAutoMoviePopulationPlacement,
  blocks: NonNullable<IAutoMoviePopulationPlacement["blocks"]>,
  prepared?: IPopulationPreparedLayouts,
): PopulationPointReader {
  return prepareBlockSlots(blocks, (block) =>
    prepareLocalPopulationPoint(
      {
        ...population,
        count: block.count,
        seed: block.seed ?? population.seed,
      },
      block.layout,
      block,
      prepared,
    ),
  );
}
