import type { IHumanBodyFitMeritEvaluation } from "./IHumanBodyFitMeritEvaluation";
import type { IHumanBodyFitMeritMisses } from "./IHumanBodyFitMeritMisses";

/**
 * The merit of a fit.
 */
export interface IHumanBodyFitMeritMerit {
  /** Signed contact, pair and floor rows for support recovery probes. */
  supportResidual(x: Float64Array): number[];

  /**
   * The iterate's actual reading, misses, selected supports and merit terms.
   */
  evaluate(x: Float64Array): IHumanBodyFitMeritEvaluation;

  /**
   * Whether every actual miss holds to its existing physical or numerical
   * bound, with physical point radii receiving no extra distance allowance.
   */
  holds(misses: IHumanBodyFitMeritMisses): boolean;
}
