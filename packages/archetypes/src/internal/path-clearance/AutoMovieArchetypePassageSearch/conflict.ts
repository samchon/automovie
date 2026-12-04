import type { AutoMovieArchetypePassage } from "../../../core/AutoMovieArchetypePassage";

import type { IPair } from "./IPair";
import type { IMinimum } from "./IMinimum";

/**
 * A conflict record of a pair over an interval.
 */
export function conflict(
  pair: IPair,
  from: number,
  to: number,
  closest: IMinimum,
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
