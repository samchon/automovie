import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
} from "@automovie/interface";

/** Record a range with its unit, its source and whether it is provisional. */
export function createArchetypeBand(
  unit: AutoMovieModelUnit,
  minimum: number,
  maximum: number,
  source: string,
  provisional?: boolean,
): IAutoMovieModelBand {
  return {
    minimum,
    maximum,
    unit,
    source,
    ...(provisional === true ? { provisional } : {}),
  };
}
