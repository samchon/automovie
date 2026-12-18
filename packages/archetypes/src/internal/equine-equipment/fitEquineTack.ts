import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";

/**
 * State a length measured on the animal the tack is fitted to. The band holds
 * that one length, and only positive ones, so a draw names a length that is not.
 */
export function fitEquineTack(metres: number): IAutoMovieModelBand {
  const positive: number = Math.max(metres, Number.MIN_VALUE);
  return AutoMovieArchetypeBand.metres(
    positive,
    positive,
    "measured on the animal it is fitted to",
  );
}
