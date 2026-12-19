import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { SWORD_ESTIMATE_SOURCE } from "./SWORD_ESTIMATE_SOURCE";

/**
 * A band in metres that is an estimate.
 */
export function estimateSwordBand(
  minimum: number,
  maximum: number,
): IAutoMovieModelBand {
  return AutoMovieArchetypeBand.metres(
    minimum,
    maximum,
    SWORD_ESTIMATE_SOURCE,
    true,
  );
}
