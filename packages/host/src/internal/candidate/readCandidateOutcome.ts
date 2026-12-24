import type { IAutoMovieHostCandidateRecord } from "../../candidate/IAutoMovieHostCandidateRecord";
import { CANDIDATE_REQUESTS } from "./CANDIDATE_REQUESTS";

/** Resolve the current review state, giving completed corrections precedence. */
export function readCandidateOutcome(
  record: IAutoMovieHostCandidateRecord,
): IAutoMovieHostCandidateRecord.Outcome {
  if (record.candidate === null) return "no-candidate";
  if (record.reviewedAt === null) return "pending";
  if (
    record.requests.some(
      (request: IAutoMovieHostCandidateRecord.IRequest): boolean =>
        CANDIDATE_REQUESTS[request.type].blocksAcceptance,
    )
  )
    return "corrected";
  return record.requests.length === 0 ? "accepted" : "revised";
}
