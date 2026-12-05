import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";

import { HURDLE_RULE_SOURCE } from "./HURDLE_RULE_SOURCE";

/**
 * A height band: the rule's height to 3 mm either way.
 */
export function hurdleHeightBand(
  metres: number,
  race: string,
): IAutoMovieArchetypeBand {
  return AutoMovieArchetypeBand.metres(
    metres - 0.003,
    metres + 0.003,
    `${HURDLE_RULE_SOURCE}: the ${race} ${metres.toFixed(3)} m, with a 3 mm tolerance above and below`,
  );
}
