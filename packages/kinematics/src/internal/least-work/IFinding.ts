import type { IAutoMovieResolvedPart, IAutoMovieResolvedViolation } from "@automovie/interface";

/** A violation with what the choice of a solve reads beside it. */
export interface IFinding extends IAutoMovieResolvedViolation {
  /** What is missing as a count of tolerances. */
  readonly weight: number;

  /**
   * The roots and coordinates that may mend it when no statement says so: all whose
   * movement changes it, and for a balance those of the bodies that are borne.
   */
  readonly reads: readonly IAutoMovieResolvedPart.IUnknown[];
}
