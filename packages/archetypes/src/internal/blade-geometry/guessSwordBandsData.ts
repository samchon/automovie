import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";

import { SWORD_BANDS_DATA_ESTIMATE } from "./SWORD_BANDS_DATA_ESTIMATE";

/**
 * A band in metres that is an estimate.
 */
export function guessSwordBandsData(
  minimum: number,
  maximum: number,
): IAutoMovieArchetypeBand {
  return AutoMovieArchetypeBand.metres(minimum, maximum, SWORD_BANDS_DATA_ESTIMATE, true);
}
