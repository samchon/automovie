import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";

/**
 * A provisional mass band in kilograms per place.
 */
export function massSeatBandsData(
  minimum: number,
  maximum: number,
): IAutoMovieArchetypeBand {
  return AutoMovieArchetypeBand.of(
    "kg",
    minimum,
    maximum,
    AutoMovieArchetypeBand.TYPICAL_MASS,
    true,
  );
}
