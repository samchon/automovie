import type { IAutoMovieHostCandidateRecord } from "../../candidate/IAutoMovieHostCandidateRecord";
import { isTableKey } from "../command/isTableKey";
import { CANDIDATE_COMMISSION } from "./CANDIDATE_COMMISSION";
import { CANDIDATE_PRODUCTIONS } from "./CANDIDATE_PRODUCTIONS";
import { CANDIDATE_REQUESTS } from "./CANDIDATE_REQUESTS";

/**
 * Refuse a stored record whose names no rule knows. A record with an unknown
 * name would otherwise leave its group or its outcome silently.
 *
 * @param file The record's path as the error names it.
 */
export function assertCandidateRecord(
  record: IAutoMovieHostCandidateRecord,
  file: string,
): void {
  if (!CANDIDATE_COMMISSION.test(record.commission))
    throw new Error(
      `${file}: commission must have 1 to 64 letters, digits and hyphens, not ${JSON.stringify(record.commission)}.`,
    );
  if (!isTableKey(CANDIDATE_PRODUCTIONS, record.production))
    refuse(file, "production", record.production, CANDIDATE_PRODUCTIONS);
  for (const [index, request] of record.requests.entries())
    if (!isTableKey(CANDIDATE_REQUESTS, request.type))
      refuse(file, `requests[${index}].type`, request.type, CANDIDATE_REQUESTS);
}

function refuse(
  file: string,
  name: string,
  value: unknown,
  table: Readonly<Record<string, unknown>>,
): never {
  throw new Error(
    `${file}: ${name} must be one of ${Object.keys(table).join(", ")}, not ${JSON.stringify(value)}.`,
  );
}
