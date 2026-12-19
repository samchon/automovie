import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type { IAutoMovieModelBand } from "@automovie/interface";

/**
 * State a length measured on the animal the tack is fitted to. The band holds
 * that one length, and only positive ones, so a draw names a length that is not.
 */
export function fitEquineTack(metres: number): IAutoMovieModelBand {
  return AutoMovieCoreModelCompiler.fixedBand(metres, {
    minimum: Number.MIN_VALUE,
    unit: "m",
    source: "measured on the animal it is fitted to",
  });
}
