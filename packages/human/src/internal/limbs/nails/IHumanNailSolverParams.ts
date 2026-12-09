/**
 * Injectable geometric and numerical solver parameters governing the biometric
 * nail-unit construction (`buildHumanNail`).
 *
 * Mathematical and geometric basis:
 * - `skinFitRmsMm`: transverse surface-fit uncertainty (mm) entering the
 *   Bayesian roll likelihood `sigma_roll = skinFitRmsMm / halfWidth`, weighed
 *   against the anatomical axial-roll prior `(roll / spread)^2`.
 * - `netCellPerRampHalf`: relief B-spline cell pitch divided by ramp half-width
 *   (`0.5` enforces sampling at `1/4` of full roll width `2 * rampHalf` per
 *   surface-lofting sampling bounds).
 * - `bedDepthOverFold`: baseline bed offset below the plate upper face as a
 *   share of proximal fold depth (`>= 0`).
 * - `rampHalfOverFold`: C2 quintic fold-ramp half-width over proximal fold
 *   depth (`> 0`).
 * - `ringSamples`: uniform circumferential phase samples per axial cross-section
 *   ring (`integer >= 36`).
 * - `bedFrameStations`: longitudinal stations along `[0, 0.9]` of the nail bed
 *   for least-squares rigid-frame alignment (`integer >= 3`).
 *
 * Provisional limitation: `skinFitRmsMm` calibrated against a single fitted
 * specimen's section RMS is an `Own` single-specimen approximation; multi-subject
 * pipelines should pass the actual surface-fitting residual of each digit.
 */
export interface IHumanNailSolverParams {
  /** Transverse surface-fit RMS uncertainty across the distal digit, mm (`> 0`). */
  readonly skinFitRmsMm: number;
  /** Relief net spacing divided by ramp half-width (`> 0`). */
  readonly netCellPerRampHalf: number;
  /** Bed recession under plate upper face over fold depth (`>= 0`). */
  readonly bedDepthOverFold: number;
  /** Fold-wall ramp half-width over fold depth (`> 0`). */
  readonly rampHalfOverFold: number;
  /** Uniform phase samples per cross-section ring (`integer >= 36`). */
  readonly ringSamples: number;
  /** Longitudinal stations fitted for the nail's rigid frame (`integer >= 3`). */
  readonly bedFrameStations: number;
}
