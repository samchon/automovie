/** A capture record that cannot serve as diagnostic evidence. */
export interface IAutoMovieCaptureRecordUnobserved {
  /** No observation is available. */
  readonly success: false;
  /** Distinguishes missing, incomplete and unreadable observation data. */
  readonly reason: "missing" | "unfinished" | "malformed";
}
