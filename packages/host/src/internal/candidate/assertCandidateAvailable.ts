import type { IAutoMovieHostCandidateRecord } from "../../candidate/IAutoMovieHostCandidateRecord";

/** Check before reading the candidate and again under the output reservation. */
export function assertCandidateAvailable(
  output: string,
  record: IAutoMovieHostCandidateRecord | null,
): asserts record is IAutoMovieHostCandidateRecord {
  if (record === null)
    throw new Error(`Open the candidate record of ${output} at intake first.`);
  if (record.candidate !== null)
    throw new Error(
      `The first candidate of ${output} is already recorded; a later candidate does not replace it.`,
    );
}
