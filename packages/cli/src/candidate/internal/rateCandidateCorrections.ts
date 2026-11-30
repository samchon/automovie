import type { IAutoMovieCliCandidateRate } from "../IAutoMovieCliCandidateRate";
import type { IAutoMovieCliCandidateRecord } from "../IAutoMovieCliCandidateRecord";
import { classifyCandidateOutcome } from "./classifyCandidateOutcome";

/**
 * Compute first-candidate outcomes and correction rates over a sample of
 * records.
 *
 * Records are grouped by production kind, then by commission. Groups follow the
 * order independent before assisted, then screenplay, motion hint, direct film,
 * generated film and asset. Groups without a record are omitted.
 *
 * @param records The sample, one record per commissioned output.
 * @returns One rate per nonempty group.
 */
export function rateCandidateCorrections(
  records: readonly IAutoMovieCliCandidateRecord[],
): IAutoMovieCliCandidateRate[] {
  const rates: IAutoMovieCliCandidateRate[] = [];
  for (const production of PRODUCTIONS)
    for (const commission of COMMISSIONS) {
      const group: IAutoMovieCliCandidateRecord[] = records.filter(
        (record: IAutoMovieCliCandidateRecord): boolean =>
          record.production === production && record.commission === commission,
      );
      if (group.length !== 0) rates.push(rate(production, commission, group));
    }
  return rates;
}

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

/* Count one group's outcomes, requests, elapsed time and cost. */
function rate(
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
  const cost: Record<string, number> = {};
  let elapsedSeconds: number = 0;
  let unpricedCandidates: number = 0;
  for (const record of group) {
    outcomes[classifyCandidateOutcome(record)] += 1;
    for (const request of record.requests) requests[request.type] += 1;
    const candidate: IAutoMovieCliCandidateRecord.ICandidate | null =
      record.candidate;
    if (candidate === null) continue;
    elapsedSeconds +=
      (Date.parse(candidate.presentedAt) - Date.parse(record.openedAt)) / 1000;
    if (candidate.cost === null) unpricedCandidates += 1;
    else
      cost[candidate.cost.unit] =
        (cost[candidate.cost.unit] ?? 0) + candidate.cost.amount;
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
    cost,
    unpricedCandidates,
  };
}
