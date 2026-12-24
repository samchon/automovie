import type { IAutoMovieAffordanceCoupling } from "@automovie/interface";

import { couplingTerms } from "./couplingTerms";

/** Every joint that a follower reads, with those that multiply a term of another. */
export function couplingLeaders<Id>(follows: IAutoMovieAffordanceCoupling<Id>): readonly Id[] {
  return couplingTerms(follows).flatMap(({ id, times }) => (times === undefined ? [id] : [id, times]));
}
