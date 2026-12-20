import type { AutoMovieCompilerRevision } from "./AutoMovieCompilerRevision";

/** A committed module submission. Admission failure preserves the prior one. */
export interface IAutoMovieCompilerSnapshot {
  /** Session that accepted the module. */
  readonly sessionId: string;

  /** Resolved module address, independent of the declaration ids inside it. */
  readonly entry: string;

  /** Revision of the complete accepted input set. */
  readonly revision: AutoMovieCompilerRevision;
}
