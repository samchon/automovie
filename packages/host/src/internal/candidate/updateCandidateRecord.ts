import type { IAutoMovieHostCandidateChange } from "../../candidate/IAutoMovieHostCandidateChange";
import type { IAutoMovieHostCandidateRecord } from "../../candidate/IAutoMovieHostCandidateRecord";

/** Apply an ordered review transition to a first-candidate record. */
export function updateCandidateRecord(
  output: string,
  record: IAutoMovieHostCandidateRecord | null,
  change: IAutoMovieHostCandidateChange,
): IAutoMovieHostCandidateRecord {
  if (change.type === "open") {
    if (record !== null)
      throw new Error(`The candidate record of ${output} is already open.`);
    return {
      output,
      commission: change.commission,
      production: change.production,
      openedAt: change.at,
      candidate: null,
      requests: [],
      reviewedAt: null,
    };
  }
  if (record === null)
    throw new Error(`Open the candidate record of ${output} at intake first.`);
  if (change.type === "present") {
    // Only the first presentation counts. A retake or replacement stays in
    // the acceptance record and its review marks.
    if (record.candidate !== null)
      throw new Error(
        `The first candidate of ${output} is already recorded; a later candidate does not replace it.`,
      );
    follow(change.candidate.presentedAt, record.openedAt, "intake");
    return { ...record, candidate: change.candidate };
  }
  const candidate: IAutoMovieHostCandidateRecord.ICandidate | null =
    record.candidate;
  if (candidate === null)
    throw new Error(`Present the first candidate of ${output} first.`);
  if (record.reviewedAt !== null)
    throw new Error(
      `The review of the first candidate of ${output} has already ended.`,
    );
  const last: string = record.requests.at(-1)?.at ?? candidate.presentedAt;
  if (change.type === "request") {
    follow(change.request.at, last, "the previous step");
    return { ...record, requests: [...record.requests, change.request] };
  }
  follow(change.at, last, "the previous step");
  return { ...record, reviewedAt: change.at };
}

/** Refuse a step recorded before the step it follows. */
function follow(at: string, previous: string, name: string): void {
  if (Date.parse(at) < Date.parse(previous))
    throw new Error(`The step at ${at} precedes ${name} at ${previous}.`);
}
