import type { IHingedSwivelBoundedBranch } from "./IHingedSwivelBoundedBranch";
import type { IHingedSwivelScore } from "./IHingedSwivelScore";

/** The argument of the prepared sweep. */
export interface IHingedSwivelBoundedSweepProps<T extends IHingedSwivelScore> {
  branches: readonly IHingedSwivelBoundedBranch<T>[];
  incumbent?: number;
  /**
   * Optional strict upper bound on exact deviation from a caller that already
   * holds a legal solution elsewhere and only needs a legal candidate at or
   * below `cutoff`. Brackets whose bound exceeds `cutoff` are skipped without
   * falling back to an unbounded visit when none qualify.
   */
  cutoff?: number;
}
