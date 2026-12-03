import type { IAutoMoviePhysicalCoupledTargetFit } from "./IAutoMoviePhysicalCoupledTargetFit";

/** The group could not be fitted as declared. */
export interface IAutoMoviePhysicalCoupledTargetFitRefused
  extends IAutoMoviePhysicalCoupledTargetFit.IInterval {
  /** Discriminant of a refused fit. */
  readonly kind: "refused";

  /**
   * The premise that failed: the group's declaration, its membership, the
   * poses, the bindings, a dependency, the budget or the geometry.
   */
  readonly reason:
    | "declaration"
    | "membership"
    | "poses"
    | "bindings"
    | "dependency"
    | "budget"
    | "geometry";

  /** Human-readable explanation of the refusal. */
  readonly detail: string;
}
