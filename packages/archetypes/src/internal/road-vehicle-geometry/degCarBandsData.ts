import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";

/**
 * A band in degrees.
 */
export function degCarBandsData(
  minimum: number,
  maximum: number,
  source: string,
  provisional?: boolean,
): IAutoMovieArchetypeBand {
  return AutoMovieArchetypeBand.of(
    "degrees",
    minimum,
    maximum,
    source,
    provisional,
  );
}
