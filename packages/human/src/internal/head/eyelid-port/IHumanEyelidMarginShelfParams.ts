/**
 * Injectable anatomical tarsal margin shelf parameters controlling the
 * anterior-posterior lid-margin platform between the skin-side ciliary border
 * and the globe-facing posterior conjunctival border (Marx's line).
 *
 * Scientific and anatomical basis:
 * - `upperMarginThicknessMm` and `lowerMarginThicknessMm` parameterize the
 *   measured free lid-margin thickness from the ciliary line to the posterior
 *   mucocutaneous border (`Source`: Hykin & Bron 1992 via Zhu et al. 2022,
 *   1.95 +/- 0.07 mm upper and 1.87 +/- 0.06 mm lower).
 * - `upperRecessMm`, `lowerRecessMm`, and `canthalRecessMm` parameterize the
 *   radial frontal tuck of the posterior conjunctival border relative to the
 *   anterior lash line (`ESTIMATE`, tapering smoothly via `sin^2` toward both
 *   canthal commissures so the canthi hug the globe cleanly).
 * - `shelfSquareness` and `canthalFadeRad` shape the G2 port band's interior
 *   cross-section (`IAutoMovieConstructionBandProfile`) so the rounded quintic
 *   chamfer resolves into a flat-to-beveled ~2 mm tarsal margin shelf while
 *   retaining exact G2 seam continuity and positive globe clearance (`ESTIMATE`).
 */
export interface IHumanEyelidMarginShelfParams {
  /**
   * Target upper eyelid free-margin anterior-posterior thickness, mm (`Source` default: 1.95 mm).
   *
   * @minimum 0
   */
  readonly upperMarginThicknessMm: number;
  /**
   * Target lower eyelid free-margin anterior-posterior thickness, mm (`Source` default: 1.87 mm).
   *
   * @minimum 0
   */
  readonly lowerMarginThicknessMm: number;
  /**
   * Mid-lid frontal outward recess of upper posterior conjunctival rail relative to ciliary line, mm (`ESTIMATE`).
   *
   * @minimum 0
   */
  readonly upperRecessMm: number;
  /**
   * Mid-lid frontal outward recess of lower posterior conjunctival rail relative to ciliary line, mm (`ESTIMATE`).
   *
   * @minimum 0
   */
  readonly lowerRecessMm: number;
  /**
   * Medial and lateral commissural frontal outward recess at the canthi, mm (`ESTIMATE`).
   *
   * @minimum 0
   */
  readonly canthalRecessMm: number;
  /**
   * Outward ciliary-edge bevel squareness as a dimensionless fraction of margin thickness (`ESTIMATE`).
   *
   * @minimum 0
   * @maximum 0.25
   */
  readonly shelfSquareness: number;
  /**
   * Angular taper span (radians) from each canthus over which the shelf profile fades C2 to zero (`ESTIMATE`).
   *
   * @exclusiveMinimum 0
   */
  readonly canthalFadeRad: number;
}
