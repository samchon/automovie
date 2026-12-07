import type { AutoMovieArchetypePassage } from "../../core/AutoMovieArchetypePassage";

import type { IPassageSearchPair } from "./IPassageSearchPair";
import type { IPassageSearchMinimum } from "./IPassageSearchMinimum";

/**
 * A conflict record of a pair over an interval.
 */
export function conflictPassageSearch(
  pair: IPassageSearchPair,
  from: number,
  to: number,
  closest: IPassageSearchMinimum,
): AutoMovieArchetypePassage.IConflict {
  return {
    subject: pair.subject,
    other: pair.other,
    from,
    to,
    seconds: closest.seconds,
    clearance: closest.clearance,
    required: pair.required,
  };
}
