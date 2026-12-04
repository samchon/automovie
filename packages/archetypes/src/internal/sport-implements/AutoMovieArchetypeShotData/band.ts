import { AutoMovieArchetypeBand } from "../../../core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeBandUnit } from "../../../core/AutoMovieArchetypeBandUnit";
import type { IAutoMovieArchetypeBand } from "../../../core/IAutoMovieArchetypeBand";

import { RULE } from "./RULE";

/**
 * A band of the rule.
 */
export function band(
  unit: AutoMovieArchetypeBandUnit,
  minimum: number,
  maximum: number,
  what: string,
): IAutoMovieArchetypeBand {
  return AutoMovieArchetypeBand.of(
    unit,
    minimum,
    maximum,
    `${RULE}: ${what}`,
  );
}
