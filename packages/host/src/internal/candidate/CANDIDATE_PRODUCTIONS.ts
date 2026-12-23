import type { IAutoMovieHostCandidateRecord } from "../../candidate/IAutoMovieHostCandidateRecord";

/** Every production kind, in the order rates list them. */
export const CANDIDATE_PRODUCTIONS: Readonly<
  Record<IAutoMovieHostCandidateRecord.Production, true>
> = { independent: true, assisted: true };
