import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeBandUnit } from "../../core/AutoMovieArchetypeBandUnit";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";

import { DISCUS_DATA_RULE } from "./DISCUS_DATA_RULE";

/**
 * A band of the rule.
 */
export function bandDiscusData(
  unit: AutoMovieArchetypeBandUnit,
  minimum: number,
  maximum: number,
  what: string,
): IAutoMovieArchetypeBand {
  return AutoMovieArchetypeBand.of(
    unit,
    minimum,
    maximum,
    `${DISCUS_DATA_RULE}: ${what}`,
  );
}
