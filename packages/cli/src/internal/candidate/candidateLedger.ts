import type { IAutoMovieCliCandidateChange } from "../../candidate/IAutoMovieCliCandidateChange";
import type { IAutoMovieCliCandidateRate } from "../../candidate/IAutoMovieCliCandidateRate";
import type { IAutoMovieCliCandidateRecord } from "../../candidate/IAutoMovieCliCandidateRecord";

const PRODUCTIONS: readonly IAutoMovieCliCandidateRecord.Production[] = [
  "independent",
  "assisted",
];

const COMMISSIONS: readonly IAutoMovieCliCandidateRecord.Commission[] = [
  "screenplay",
  "motion-hint",
  "direct-film",
  "generated-film",
  "asset",
];

/** Apply an ordered review transition to a first-candidate record. */
export function updateCandidateRecord(
  output: string,
  record: IAutoMovieCliCandidateRecord | null,
  change: IAutoMovieCliCandidateChange,
): IAutoMovieCliCandidateRecord {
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
  const candidate: IAutoMovieCliCandidateRecord.ICandidate | null =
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

/** Summarize review and resource outcomes for each represented sample group. */
export function rateCandidates(
  records: readonly IAutoMovieCliCandidateRecord[],
): IAutoMovieCliCandidateRate[] {
  const rates: IAutoMovieCliCandidateRate[] = [];
  for (const production of PRODUCTIONS)
    for (const commission of COMMISSIONS) {
      const group: IAutoMovieCliCandidateRecord[] = records.filter(
        (record: IAutoMovieCliCandidateRecord): boolean =>
          record.production === production && record.commission === commission,
      );
      if (group.length !== 0)
        rates.push(summarizeCandidateGroup(production, commission, group));
    }
  return rates;
}

/* Refuse a step recorded before the step it follows. */
function follow(at: string, previous: string, name: string): void {
  if (Date.parse(at) < Date.parse(previous))
    throw new Error(`The step at ${at} precedes ${name} at ${previous}.`);
}

/* Count one group's outcomes, requests, elapsed time and cost. */
function summarizeCandidateGroup(
  production: IAutoMovieCliCandidateRecord.Production,
  commission: IAutoMovieCliCandidateRecord.Commission,
  group: readonly IAutoMovieCliCandidateRecord[],
): IAutoMovieCliCandidateRate {
  const outcomes: Record<IAutoMovieCliCandidateRecord.Outcome, number> = {
    "no-candidate": 0,
    pending: 0,
    corrected: 0,
    revised: 0,
    accepted: 0,
  };
  const requests: Record<IAutoMovieCliCandidateRecord.RequestType, number> = {
    correction: 0,
    revision: 0,
  };
  const cost: Map<string, number> = new Map();
  let elapsedSeconds: number = 0;
  let unpricedCandidates: number = 0;
  for (const record of group) {
    outcomes[readCandidateOutcome(record)] += 1;
    for (const request of record.requests) requests[request.type] += 1;
    const candidate: IAutoMovieCliCandidateRecord.ICandidate | null =
      record.candidate;
    if (candidate === null) continue;
    elapsedSeconds +=
      (Date.parse(candidate.presentedAt) - Date.parse(record.openedAt)) / 1000;
    if (candidate.cost === null) unpricedCandidates += 1;
    else
      cost.set(
        candidate.cost.unit,
        (cost.get(candidate.cost.unit) ?? 0) + candidate.cost.amount,
      );
  }
  const decided: number =
    outcomes.corrected + outcomes.revised + outcomes.accepted;
  return {
    production,
    commission,
    records: group.length,
    outcomes,
    requests,
    correctionRate: decided === 0 ? null : outcomes.corrected / decided,
    elapsedSeconds,
    cost: Object.fromEntries(cost),
    unpricedCandidates,
  };
}
