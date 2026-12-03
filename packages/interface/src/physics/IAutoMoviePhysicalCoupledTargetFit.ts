import type { IAutoMoviePhysicalCoupledTargetFitRefused } from "./IAutoMoviePhysicalCoupledTargetFitRefused";
import type { IAutoMoviePhysicalCoupledTargetFitUnconverged } from "./IAutoMoviePhysicalCoupledTargetFitUnconverged";

/** Status and signed witnesses for an explicitly coupled target interval. */
export namespace IAutoMoviePhysicalCoupledTargetFit {
  /** Stable identity of one admitted output interval and its group. */
  export interface IInterval {
    /** Output interval index. Frame zero seeds the simulation. */
    readonly step: number;
    /** Exact authored group id. Empty when a malformed label cannot be named. */
    readonly group: string;
    /** Body ids sorted by ordinal string order. */
    readonly members: readonly string[];
  }

  /** Signed residual of one admitted binding or point constraint. */
  export interface IWitness {
    /** Member body whose target declares the relationship. */
    readonly body: string;
    /** The relationship's authored id, unique within that body's target. */
    readonly id: string;
    /** Collider-relative contact binding, or articulated point bound. */
    readonly kind: "binding" | "point";
    /** Signed components in metres, including any binding weighting. */
    readonly components: readonly number[];
  }

  /** Observed quantities from one bounded target fit. */
  export interface IReport {
    /** Attempted bounded updates. */
    readonly iterations: number;
    /** Requested tolerance of the accepted combined metre residual. */
    readonly tolerance: number;
    /** Euclidean norm of the final combined metre residual. */
    readonly residual: number;
    /** Signed residual of every admitted relationship, members in ordinal order. */
    readonly witnesses: readonly IWitness[];
  }

  /** Report from a coupled interval target that converged. */
  export interface IConverged extends IInterval, IReport {
    /** Discriminant of a converged fit. */
    readonly kind: "converged";
  }

  /** A group failure rejects the bake that requested it. */
  export type IFailure =
    | IAutoMoviePhysicalCoupledTargetFitRefused
    | IAutoMoviePhysicalCoupledTargetFitUnconverged;

  /**
   * Successful target-fit reports by authored step, then in the order of the
   * step's group names; a step without a fitted group holds none.
   */
  export type ISeries = readonly (
    | readonly (IConverged | undefined)[]
    | undefined
  )[];
}
