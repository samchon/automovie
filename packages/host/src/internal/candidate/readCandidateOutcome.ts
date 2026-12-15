import type { IAutoMovieHostCandidateRecord } from "../../candidate/IAutoMovieHostCandidateRecord";

/** Resolve the current review state, giving completed corrections precedence. */
export function readCandidateOutcome(
  record: IAutoMovieHostCandidateRecord,
): IAutoMovieHostCandidateRecord.Outcome {
  if (record.candidate === null) return "no-candidate";
  if (record.reviewedAt === null) return "pending";
  if (
    record.requests.some(
      (request: IAutoMovieHostCandidateRecord.IRequest): boolean =>
        request.type === "correction",
    )
  )
    return "corrected";
  return record.requests.length === 0 ? "accepted" : "revised";
}
