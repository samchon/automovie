import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";

/**
 * A band in kilograms.
 */
export function kgDrinkwareBandsData(
  minimum: number,
  maximum: number,
  source: string,
  provisional?: boolean,
): IAutoMovieArchetypeBand {
  return AutoMovieArchetypeBand.of(
    "kg",
    minimum,
    maximum,
    source,
    provisional,
  );
}
