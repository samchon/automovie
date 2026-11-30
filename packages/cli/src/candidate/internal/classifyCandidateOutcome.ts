import type { IAutoMovieCliCandidateRecord } from "../IAutoMovieCliCandidateRecord";

/**
 * Derive the outcome of a commissioned output's first candidate.
 *
 * The outcome is derived from the record and never authored, so it always
 * agrees with the recorded candidate, requests and review.
 *
 * @param record The first-candidate record.
 * @returns `no-candidate` before a presentation, `pending` while the review
 *   continues, then `corrected` when a correction within the agreed scope was
 *   requested, `revised` when only other revisions were requested and
 *   `accepted` without a request.
 */
export function classifyCandidateOutcome(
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
