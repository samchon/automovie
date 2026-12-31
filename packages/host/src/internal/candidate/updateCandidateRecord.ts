import type { IAutoMovieHostCandidateChange } from "../../candidate/IAutoMovieHostCandidateChange";
import type { IAutoMovieHostCandidateRecord } from "../../candidate/IAutoMovieHostCandidateRecord";

import { assertCandidateAvailable } from "./assertCandidateAvailable";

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
  if (change.type === "present") {
    assertCandidateAvailable(output, record);
    follow(change.candidate.presentedAt, record.openedAt, "intake");
    return { ...record, candidate: change.candidate };
  }
  if (record === null)
    throw new Error(`Open the candidate record of ${output} at intake first.`);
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
