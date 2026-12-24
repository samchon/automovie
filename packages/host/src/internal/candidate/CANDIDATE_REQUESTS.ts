import type { IAutoMovieHostCandidateRecord } from "../../candidate/IAutoMovieHostCandidateRecord";
import type { ICandidateRequestType } from "./ICandidateRequestType";

/** Every class of user request, with its effect on the outcome. */
export const CANDIDATE_REQUESTS: Readonly<
  Record<IAutoMovieHostCandidateRecord.RequestType, ICandidateRequestType>
> = {
  correction: { blocksAcceptance: true },
  revision: { blocksAcceptance: false },
};
