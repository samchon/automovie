import type { IAutoMoviePopulationPlacement } from "@automovie/interface";

import type { PopulationPointReader } from "./PopulationPointReader";
import { prepareLocalPopulationPoint } from "./prepareLocalPopulationPoint";

/**
 * Prepare the places of a population laid in blocks: each by its block's own
 * layout, count and seed (the population's when absent), turned and moved with
 * the block. A slot beyond the blocks' counts continues the last block.
 */
export function prepareBlockPoint(
  population: IAutoMoviePopulationPlacement,
  blocks: NonNullable<IAutoMoviePopulationPlacement["blocks"]>,
): PopulationPointReader {
  const rows = blocks.map((block) => ({
    count: block.count,
    read: prepareLocalPopulationPoint(
      {
        ...population,
        count: block.count,
        seed: block.seed ?? population.seed,
      },
      block.layout,
      block,
    ),
  }));
  return (slot) => {
    let within: number = slot;
    let at: number = 0;
    while (at + 1 < rows.length && within >= rows[at]!.count) {
      within -= rows[at]!.count;
      ++at;
    }
    return rows[at]!.read(within);
  };
}
