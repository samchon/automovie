/**
 * Injectable parameters for solving the carpometacarpal (CMC) neutral-0 thumb
 * adduction rotation against continuous thumb and hand skin surfaces.
 *
 * Anatomical and mathematical basis (`Derived` skin-clearance law, `ESTIMATE` tolerances):
 * - Neutral-0 holds the thumb adducted toward the index metacarpal axis along
 *   the minimal-geodesic arc (`humanMinimalArcRotation`) as far as the distal
 *   thumb skin (strictly past the MCP joint, excluding the thenar mass rooted
 *   inside the hand) stays outside the hand skin by at least `clearanceMm`.
 * - Each candidate point is tested via stationary-foot surface projection
 *   (`AutoMovieGeometrySolidFoot.of`) converged to tangential tolerance
 *   `footToleranceMm`, with outward surface normal oriented away from the
 *   nearest sampled hand ring centroid.
 *
 * Provisional limitation: `footToleranceMm` and zero-margin contact
 * (`clearanceMm = 0`) are `ESTIMATE` numerical tolerances calibrated on one
 * experimental specimen; future revisions may introduce finite soft-tissue
 * compliance or passive CMC ligamentous equilibrium bounds.
 */
export interface IHumanNeutralThumbParams {
  /**
   * Tangential convergence tolerance for projection onto the hand skin in mm.
   *
   * @exclusiveMinimum 0
   */
  readonly footToleranceMm: number;
  /**
   * Required signed outward clearance between distal thumb and hand in mm.
   *
   * @minimum 0
   */
  readonly clearanceMm: number;
  /** Digit family name identifying the thumb in an assembly. */
  readonly thumbDigitName: string;
  /** Segment frame name identifying the parent hand frame. */
  readonly handFrameName: string;
  /** Segment frame name identifying the thumb metacarpal frame. */
  readonly thumbFrameName: string;
}
