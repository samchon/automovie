import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";

/**
 * A diameter band from a rule's circumference limits, metres.
 */
export function ballDiameterBand(
  minimum: number,
  maximum: number,
  source: string,
  provisional: boolean = false,
): IAutoMovieModelBand {
  return AutoMovieArchetypeBand.metres(
    minimum / Math.PI,
    maximum / Math.PI,
    source,
    provisional,
  );
}
