import type { IAutoMovieRecoveryPixelLimitReport } from "../..";

/**
 * Joint refinement report for a fixed population of retained calibrated pixel
 * observations. It records the completed numerical fit, including its local
 * stopping condition and available optional diagnostics.
 */
export interface IAutoMovieRecoveryMapJointFit {
  /** Whether the fit reached its local numerical convergence rule. */
  converged: boolean;

  /** Why the fit stopped. `iteration-budget` is the only one that is no convergence. */
  termination:
    | "gradient"
    | "step"
    | "cost"
    | "iteration-budget";

  /** Number of evaluated trials. */
  iterations: number;

  /** Trials that lowered the cost and were kept. */
  acceptedSteps: number;

  /**
   * Number of retained measurements used by both the initial and final
   * objectives.
   */
  observationCount: number;

  /**
   * Initial soft-L1 sum of the two-coordinate residual norms, in squared
   * pixels.
   */
  initialCost: number;

  /** Final soft-L1 sum on exactly the same observations, in squared pixels. */
  finalCost: number;

  /** Initial unweighted sum of squared Euclidean pixel residual norms. */
  initialSquaredError: number;

  /**
   * Final unweighted sum of squared Euclidean pixel residual norms on the fixed
   * population.
   */
  finalSquaredError: number;

  /**
   * Smallest visited singular-value ratio of the undamped, column-scaled
   * reduced camera design.
   */
  minimumCameraDesignRatio: number;

  /**
   * Smallest visited singular-value ratio of the undamped, column-scaled point
   * blocks.
   */
  minimumPointDesignRatio: number;

  /** How the fit ended within the pixel limit. Absent without that request. */
  pixelLimit?: IAutoMovieRecoveryPixelLimitReport;
}
