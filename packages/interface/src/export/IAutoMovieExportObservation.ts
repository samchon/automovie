import type { AutoMovieExportMetric } from "./AutoMovieExportMetric";

/** A measured maximum with its witness and any independent analytic bound. */
export interface IAutoMovieExportObservation {
  /** Evidence kind. */
  readonly type: "measured";

  /** Quantity and unit. */
  readonly metric: AutoMovieExportMetric;

  /**
   * Largest absolute residual found at the tested samples.
   *
   * @minimum 0
   */
  readonly maximum: number;

  /**
   * Source address and sample identifying that maximum.
   *
   * @minItems 1
   */
  readonly witness: readonly string[];

  /**
   * Proven upper bound over the full domain, or null for sampled evidence.
   *
   * @minimum 0
   */
  readonly bound: number | null;
}
