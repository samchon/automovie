import type { LoftContourRestartReason } from "./LoftContourRestartReason";

/**
 * General contour clear-run bypass and restart accounting for a loft mesh.
 *
 * All counts are exact deterministic totals for the single `contourLoftComposition`
 * or `meshLoftGrid` call that produced the mesh.
 */
export interface ILoftContourAccounting {
  readonly clearRunsFound: number;
  readonly clearRunsSpliced: number;
  readonly cellsSkipped: number;
  readonly restarts: readonly LoftContourRestartReason[];
  readonly collarProbesFailed?: number;
  readonly facesDiscarded?: number;
  readonly shellComponents?: number;
}
