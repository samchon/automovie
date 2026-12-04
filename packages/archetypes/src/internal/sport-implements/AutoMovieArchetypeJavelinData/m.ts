import { AutoMovieArchetypeBand } from "../../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../../core/IAutoMovieArchetypeBand";

import { RULE } from "./RULE";

/**
 * A band in metres of the rule.
 */
export function m(
  minimum: number,
  maximum: number,
  what: string,
): IAutoMovieArchetypeBand {
  return AutoMovieArchetypeBand.metres(minimum, maximum, `${RULE}: ${what}`);
}
