import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { SWORD_ESTIMATE_SOURCE } from "./SWORD_ESTIMATE_SOURCE";

/**
 * A band in metres that is an estimate.
 */
export function estimateSwordBand(
  minimum: number,
  maximum: number,
): IAutoMovieArchetypeBand {
  return AutoMovieArchetypeBand.metres(
    minimum,
    maximum,
    SWORD_ESTIMATE_SOURCE,
    true,
  );
}
