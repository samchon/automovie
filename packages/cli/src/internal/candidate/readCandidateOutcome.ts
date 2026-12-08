import type { IAutoMovieCliCandidateRecord } from "../../candidate/IAutoMovieCliCandidateRecord";

/** Resolve the current review state, giving completed corrections precedence. */
export function readCandidateOutcome(
  record: IAutoMovieCliCandidateRecord,
): IAutoMovieCliCandidateRecord.Outcome {
  if (record.candidate === null) return "no-candidate";
  if (record.reviewedAt === null) return "pending";
  if (
    record.requests.some(
      (request: IAutoMovieCliCandidateRecord.IRequest): boolean =>
        request.type === "correction",
    )
  )
    return "corrected";
  return record.requests.length === 0 ? "accepted" : "revised";
}
