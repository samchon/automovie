import type { IAutoMoviePhysicalCoupledTargetFit } from "./IAutoMoviePhysicalCoupledTargetFit";

/** Attempted solve that stopped before meeting the tolerance. */
export interface IAutoMoviePhysicalCoupledTargetFitUnconverged
  extends
    IAutoMoviePhysicalCoupledTargetFit.IInterval,
    IAutoMoviePhysicalCoupledTargetFit.IReport {
  /** Discriminant of an unconverged fit. */
  readonly kind: "unconverged";

  /**
   * Why it stopped: `iteration-budget` ran out of updates, `stalled` made
   * no further progress.
   */
  readonly reason: "iteration-budget" | "stalled";
}
