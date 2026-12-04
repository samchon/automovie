import type { AutoMovieArchetypeBandUnit } from "../../core/AutoMovieArchetypeBandUnit";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";

/**
 * Record an ordered interval with its unit and source, including the provisional flag when selected.
 */
export function createArchetypeBand(
  unit: AutoMovieArchetypeBandUnit,
  minimum: number,
  maximum: number,
  source: string,
  provisional?: boolean,
): IAutoMovieArchetypeBand {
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
