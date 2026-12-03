import type { IAutoMovieHumanF1NativeRoot } from "./IAutoMovieHumanF1NativeRoot";

/** A root inspection column whose physical source derivatives are unavailable. */
export interface IAutoMovieHumanF1NativeRootUnavailable
  extends IAutoMovieHumanF1NativeRoot.IRootRow {
  /** Missing physical source2 remains explicit. */
  success: false;
  /** Original reader/admission failure, without a fabricated zero derivative. */
  unavailable: string;
}
