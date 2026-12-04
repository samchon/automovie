import { AutoMovieArchetypeBand } from "../../../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../../../core/IAutoMovieArchetypeBand";

import { ESTIMATE } from "./ESTIMATE";

/**
 * A band in metres that is an estimate.
 */
export function guess(
  minimum: number,
  maximum: number,
): IAutoMovieArchetypeBand {
  return AutoMovieArchetypeBand.metres(minimum, maximum, ESTIMATE, true);
}
