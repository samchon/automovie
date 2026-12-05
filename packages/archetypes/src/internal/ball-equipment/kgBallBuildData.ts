import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";

/**
 * A mass band, kilograms.
 */
export function kgBallBuildData(
  minimum: number,
  maximum: number,
  source: string,
  provisional: boolean = false,
): IAutoMovieArchetypeBand {
  return AutoMovieArchetypeBand.of(
    "kg",
    minimum,
    maximum,
    source,
    provisional,
  );
}
