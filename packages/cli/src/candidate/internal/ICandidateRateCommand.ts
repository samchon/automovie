/** Compute correction rates over record files. */
export interface ICandidateRateCommand {
  /** Discriminant. */
  type: "rate";

  /** Paths of the sample's record files. */
  records: string[];
}
