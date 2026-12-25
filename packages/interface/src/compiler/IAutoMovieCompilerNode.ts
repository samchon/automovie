import type { IAutoMovieCompilerLocation } from "./IAutoMovieCompilerLocation";

/** A named declaration. */
export interface IAutoMovieCompilerNode {
  /** Stable identifier within the module's collection. */
  readonly id: string;

  /**
   * Authored position, excluded from the physical value's identity. The loaders of a production
   * write it. Absent, a finding names the declaration by its path and its id.
   */
  readonly location?: IAutoMovieCompilerLocation;
}
