/**
 * Injectable differential-geometric parameters for the auricular concha-floor
 * concave paraboloid bowl and polar cap closure.
 *
 * Scientific and anatomical basis:
 * - `poleStationMm` places the concha-floor pole along the auricular normal
 *   axis so the deepest bowl point matches measured auricular conchal depth
 *   (`Source`: Zhu et al. 2017, *Int J Morphol* 35(4):1451-1458, women left
 *   9.65 +/- 0.94 mm, right 9.53 +/- 0.98 mm perpendicular depth from rim
 *   plane to floor point P6; single-specimen station offset is `Own`).
 * - `bowlCurvaturePerMm` (`k >= 0`) and optional `tangentPlaneCoupling`
 *   (`tau in [0, 1]`) define the C2 tilted concave paraboloid Taylor expansion
 *   `z(r, phi) = poleStationMm + tau * r * (g_x cos phi + g_y sin phi) + 0.5 * k * r^2`
 *   (`Derived`), where `(g_x, g_y)` is recovered directly by 1D Fourier
 *   projection of the incoming concha wall at `blendStartStationMm`. Matching
 *   the natural anatomical tilt of the cavum conchae floor prevents kinks,
 *   concentric rings, and convex mounds when the concha floor is oblique to
 *   the auricular loft axis.
 * - `capLengthMm`, `capRadiusMm`, and `capRings` bound the terminal polar cap
 *   slope `2 * capLengthMm / capRadiusMm` (`ESTIMATE`) so the sub-pixel pole
 *   closes flat without specular shading artifacts while satisfying engine
 *   `admitPole` vanishing-relief contracts.
 */
export interface IHumanAuricleConchaFloorParams {
  /** Terminal pole station along the auricle path axis, mm. */
  readonly poleStationMm: number;
  /** Axial length of the terminal polar cap (`poleStationMm - capStart`), mm (`> 0`). */
  readonly capLengthMm: number;
  /** Circular ring radius at the terminal cap start section, mm (`> 0`). */
  readonly capRadiusMm: number;
  /** Ring subdivisions across the terminal polar cap (integer `>= 2`). */
  readonly capRings: number;
  /** Station where the concha-floor paraboloid blend begins (`< coreStartStationMm`), mm. */
  readonly blendStartStationMm: number;
  /** Station where the concha floor reaches full axisymmetric concavity (`< poleStationMm`), mm. */
  readonly coreStartStationMm: number;
  /** Concave paraboloid bowl curvature `k >= 0` in `z(r) = z_pole + 0.5 * k * r^2`, mm^-1. */
  readonly bowlCurvaturePerMm: number;
  /**
   * First-harmonic Fourier tangent-plane coupling `tau` matching oblique floor tilt (default `0`).
   *
   * @minimum 0
   * @maximum 1
   */
  readonly tangentPlaneCoupling?: number;
  /** Uniform cubic B-spline row count for the synthesized concha-floor relief (`>= 8`). */
  readonly poleReliefRows: number;
  /** Uniform cubic B-spline column count for the synthesized concha-floor relief (`>= 8`). */
  readonly poleReliefColumns: number;
}
