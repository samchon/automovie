import type { AutoMovieCompilerKey } from "./AutoMovieCompilerKey";

/** A compiler-issued source pin, usable until released by its owner. */
export interface IAutoMovieCompilerGeneration {
  /** Identity of the session retaining the source. */
  readonly sessionId: string;

  /** Digest of the compiler bundle that admitted the source. */
  readonly digest: AutoMovieCompilerKey;

  /** Resolved module entry. */
  readonly entry: string;

  /** Committed database revision at admission. */
  readonly revision: number;
}
