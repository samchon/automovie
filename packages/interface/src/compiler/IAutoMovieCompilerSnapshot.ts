/** A committed module submission. Admission failure preserves the prior one. */
export interface IAutoMovieCompilerSnapshot {
  /** Session that accepted the module. */
  readonly sessionId: string;

  /** Resolved module address, independent of the declaration ids inside it. */
  readonly entry: string;

  /** Monotone counter. One changed submission advances it once. */
  readonly revision: number;
}
