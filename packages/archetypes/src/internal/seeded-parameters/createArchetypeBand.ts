import type { AutoMovieModelUnit, IAutoMovieModelBand } from "@automovie/interface";

/** Record a range with its unit, its source and whether it is provisional. */
export function createArchetypeBand(
  unit: AutoMovieModelUnit,
  minimum: number,
  maximum: number,
  source: string,
  provisional?: boolean,
): IAutoMovieModelBand {
  if (minimum > maximum)
    throw new Error(
      `A band runs from its least to its greatest value: ${minimum} to ${maximum} (${source})`,
    );
  return {
    minimum,
    maximum,
    unit,
    source,
    ...(provisional === true ? { provisional } : {}),
  };
}
