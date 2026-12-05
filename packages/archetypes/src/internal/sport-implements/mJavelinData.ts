import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";

import { JAVELIN_DATA_RULE } from "./JAVELIN_DATA_RULE";

/**
 * A band in metres of the rule.
 */
export function mJavelinData(
  minimum: number,
  maximum: number,
  what: string,
): IAutoMovieArchetypeBand {
  return AutoMovieArchetypeBand.metres(minimum, maximum, `${JAVELIN_DATA_RULE}: ${what}`);
}
