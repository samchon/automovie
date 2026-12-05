import type { IAutoMovieCliCandidateRate } from "../../candidate/IAutoMovieCliCandidateRate";
import type { IAutoMovieCliCandidateRecord } from "../../candidate/IAutoMovieCliCandidateRecord";
import { readCandidateOutcome } from "./readCandidateOutcome";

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

/** Count one group's outcomes, requests, elapsed time and cost. */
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
