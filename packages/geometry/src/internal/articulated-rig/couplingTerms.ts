import type { IAutoMovieModelTransmission } from "@automovie/interface";

/** What each leader of a joint gives it. A ratio or a table is the one term of its only leader. */
export function couplingTerms<Id>(follows: IAutoMovieModelTransmission<Id>): readonly IAutoMovieModelTransmission.ITerm<Id>[] {
  return follows.type === "sum" ? follows.terms : [follows];
}
