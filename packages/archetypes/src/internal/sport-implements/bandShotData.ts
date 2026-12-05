import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeBandUnit } from "../../core/AutoMovieArchetypeBandUnit";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";

import { SHOT_DATA_RULE } from "./SHOT_DATA_RULE";

/**
 * A band of the rule.
 */
export function bandShotData(
  unit: AutoMovieArchetypeBandUnit,
  minimum: number,
  maximum: number,
  what: string,
): IAutoMovieArchetypeBand {
  return AutoMovieArchetypeBand.of(
    unit,
    minimum,
    maximum,
    `${SHOT_DATA_RULE}: ${what}`,
  );
}
