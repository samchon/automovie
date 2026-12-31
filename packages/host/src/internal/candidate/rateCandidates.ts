import { AutoMovieGeometryText } from "@automovie/geometry";

import type { IAutoMovieHostCandidateRate } from "../../candidate/IAutoMovieHostCandidateRate";
import type { IAutoMovieHostCandidateRecord } from "../../candidate/IAutoMovieHostCandidateRecord";
import { CANDIDATE_PRODUCTIONS } from "./CANDIDATE_PRODUCTIONS";
import { readCandidateOutcome } from "./readCandidateOutcome";

/**
 * Summarize review and resource outcomes for each represented sample group, by
 * production kind and then by commission name.
 */
export function rateCandidates(
  records: readonly IAutoMovieHostCandidateRecord[],
): IAutoMovieHostCandidateRate[] {
  const rates: IAutoMovieHostCandidateRate[] = [];
  type Groups = Map<
    IAutoMovieHostCandidateRecord.Commission,
    IAutoMovieHostCandidateRecord[]
  >;
  const groups: Map<IAutoMovieHostCandidateRecord.Production, Groups> = new Map();
  for (const record of records) {
    const { production, commission } = record;
    const commissions: Groups = groups.get(production) ?? new Map();
    const group: IAutoMovieHostCandidateRecord[] = commissions.get(commission) ?? [];
    group.push(record);
    commissions.set(commission, group);
    groups.set(production, commissions);
  }
  for (const production of Object.keys(
    CANDIDATE_PRODUCTIONS,
  ) as IAutoMovieHostCandidateRecord.Production[]) {
    const commissions: Groups | undefined = groups.get(production);
    if (commissions === undefined) continue;
    for (const commission of [...commissions.keys()].sort(
      AutoMovieGeometryText.compareCodeUnits,
    ))
      rates.push(
        summarizeCandidateGroup(production, commission, commissions.get(commission)!),
      );
  }
  return rates;
}

/** Count one group's outcomes, requests, elapsed time and cost. */
function summarizeCandidateGroup(
  production: IAutoMovieHostCandidateRecord.Production,
  commission: IAutoMovieHostCandidateRecord.Commission,
  group: readonly IAutoMovieHostCandidateRecord[],
): IAutoMovieHostCandidateRate {
  const outcomes: Record<IAutoMovieHostCandidateRecord.Outcome, number> = {
    "no-candidate": 0,
    pending: 0,
    corrected: 0,
    revised: 0,
    accepted: 0,
  };
  const requests: Record<IAutoMovieHostCandidateRecord.RequestType, number> = {
    correction: 0,
    revision: 0,
  };
  const cost: Map<string, number> = new Map();
  let elapsedSeconds: number = 0;
  let unpricedCandidates: number = 0;
  for (const record of group) {
    outcomes[readCandidateOutcome(record)] += 1;
    for (const request of record.requests) requests[request.type] += 1;
    const candidate: IAutoMovieHostCandidateRecord.ICandidate | null =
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
