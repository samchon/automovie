/** Compute correction rates over record files. */
export interface ICandidateRateCommand {
  type: "rate";

  /** Paths of the sample's record files. */
  records: string[];
}
