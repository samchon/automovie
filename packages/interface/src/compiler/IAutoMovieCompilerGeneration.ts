import type { AutoMovieCompilerKey } from "./AutoMovieCompilerKey";
import type { IAutoMovieCompilerSnapshot } from "./IAutoMovieCompilerSnapshot";

/** A compiler-issued source pin, usable until released by its owner. */
export interface IAutoMovieCompilerGeneration extends IAutoMovieCompilerSnapshot {
  /** Digest of the compiler bundle that admitted the source. */
  readonly digest: AutoMovieCompilerKey;

  /** Independent retention handle, invalid after this pin is released. */
  readonly pin: string;
}
