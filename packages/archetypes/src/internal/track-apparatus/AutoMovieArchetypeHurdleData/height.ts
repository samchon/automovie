import { AutoMovieArchetypeBand } from "../../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../../core/IAutoMovieArchetypeBand";

import { RULE } from "./RULE";

/**
 * A height band: the rule's height to 3 mm either way.
 */
export function height(
  metres: number,
  race: string,
): IAutoMovieArchetypeBand {
  return AutoMovieArchetypeBand.metres(
    metres - 0.003,
    metres + 0.003,
    `${RULE}: the ${race} ${metres.toFixed(3)} m, with a 3 mm tolerance above and below`,
  );
}
