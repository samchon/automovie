import { AutoMovieArchetypeBand } from "../../../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../../../core/IAutoMovieArchetypeBand";

/**
 * A band in metres.
 */
export function band(
  minimum: number,
  maximum: number,
  source: string,
  provisional?: boolean,
): IAutoMovieArchetypeBand {
  return AutoMovieArchetypeBand.of(
    "m",
    minimum,
    maximum,
    source,
    provisional,
  );
}
