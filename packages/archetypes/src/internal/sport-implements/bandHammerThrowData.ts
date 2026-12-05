import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeBandUnit } from "../../core/AutoMovieArchetypeBandUnit";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";

import { HAMMER_THROW_DATA_RULE } from "./HAMMER_THROW_DATA_RULE";

/**
 * A band of the rule.
 */
export function bandHammerThrowData(
  unit: AutoMovieArchetypeBandUnit,
  minimum: number,
  maximum: number,
  what: string,
): IAutoMovieArchetypeBand {
  return AutoMovieArchetypeBand.of(
    unit,
    minimum,
    maximum,
    `${HAMMER_THROW_DATA_RULE}: ${what}`,
  );
}
