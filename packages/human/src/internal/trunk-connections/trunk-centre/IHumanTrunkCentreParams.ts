/**
 * Injectable parameters controlling Gaussian-smoothed area-centroid centre-line
 * estimation for a conic loft family.
 *
 * Mathematical basis:
 * - Each section's intrinsic centre is its 2D area centroid computed via polar
 *   Green's theorem quadrature (`Derived`).
 * - Arclength-weighted Gaussian smoothing with bandwidth
 *   `sigma = scaleShare * meanGuideReach` balances star-shape margin against
 *   longitudinal column slant (`ESTIMATE` smoothing share).
 * - Optional rounding to `quantizationStepMm` matches knot storage precision
 *   (0 disables rounding).
 */
export interface IHumanTrunkCentreParams {
  /**
   * Smoothing bandwidth as a non-negative share of the family's mean guide reach.
   *
   * @minimum 0
   */
  readonly scaleShare: number;
  /** Uniform angular quadrature samples per section (integer >= 16). */
  readonly quadraturePhases: number;
  /** Output rounding precision in mm (0 disables quantization; must be >= 0). */
  readonly quantizationStepMm: number;
}
