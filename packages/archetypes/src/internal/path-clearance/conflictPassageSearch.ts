import type { AutoMovieArchetypePassage } from "../../core/AutoMovieArchetypePassage";
import type { IPassageSearchMinimum } from "./IPassageSearchMinimum";
import type { IPassageSearchPair } from "./IPassageSearchPair";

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
