import type { IAutoMovieHostCandidateRecord } from "../../candidate/IAutoMovieHostCandidateRecord";

/** The closed value sets of the candidate options, by option name. */
export const CANDIDATE_VALUES: ICandidateValues = {
  commission: [
    "screenplay",
    "motion-hint",
    "direct-film",
    "generated-film",
    "asset",
  ],
  production: ["independent", "assisted"],
  mode: ["still", "playback", "listening", "reading"],
  type: ["correction", "revision"],
};

/** Each option's values in the record contract. */
interface ICandidateValues {
  readonly commission: readonly IAutoMovieHostCandidateRecord.Commission[];
  readonly production: readonly IAutoMovieHostCandidateRecord.Production[];
  readonly mode: readonly IAutoMovieHostCandidateRecord.ObservationMode[];
  readonly type: readonly IAutoMovieHostCandidateRecord.RequestType[];
}
