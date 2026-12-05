import type { IHumanArmTrajectorySmoothTerm } from "./IHumanArmTrajectorySmoothTerm";

/**
 * The quadratic terms of a context and their curvature.
 */
export interface IHumanArmTrajectorySmooth {
  /**
   * The convex model's variables.
   */
  vars: number;

  /**
   * Its half-bandwidth.
   */
  band: number;

  /**
   * The terms' summed curvature, twice each weight times its coefficients'
   * outer product.
   */
  p: Float64Array[];

  /**
   * The terms, each arm's second differences by waypoint and coordinate, then
   * its anchor's.
   */
  terms: IHumanArmTrajectorySmoothTerm[];
}
