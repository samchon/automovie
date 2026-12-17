/**
 * Injectable parameters for half-ellipsoid distal digit dome closure and
 * optional shoulder-corner regularization.
 *
 * Mathematical and anatomical basis:
 * - Models a fingertip or toe tip as a half-ellipsoid of axial length `H`
 *   meeting the loft wall at station `from = pole - H` with section mean reach
 *   `R = reach(from)`:
 *   `r(d) = R * sqrt(1 - (d / H)^2)` for `d in [0, H]` (`Derived` elliptic
 *   profile parameterized by dimensionless slenderness ratio `lengthOverReach = H / R`).
 * - Because `from` solves `pole - from = (H / R) * reach(from)`, dome length
 *   scales proportionally with local digit thickness rather than staying fixed
 *   in millimetres.
 * - Meshing the quarter-turn polar cap in `capRings` equal steps of
 *   `sqrt(pole - s)` keeps ring-to-ring normal turn bounded near `pi / (2 * capRings)`.
 * - Optional `leastShoulder` clamps tight conic shoulders `rho` up to prevent
 *   faceted corners on blunt domes, activating adaptive phase turn spacing
 *   `corneredPhaseTurnRad` only when a stored arc falls below `leastShoulder`.
 *
 * Provisional limitation: digit-group ratios (`lengthOverReach`, `leastShoulder`,
 * `corneredPhaseTurnRad`, `capRings`) in specimen presets are `Own` / `ESTIMATE`
 * readings calibrated on one experimental specimen rather than population digit
 * pad biometry.
 */
export interface IHumanTipDomeParams {
  /** Target half-ellipsoid axial length divided by mean section reach at `from` (`H / R > 0`). */
  readonly lengthOverReach: number;
  /** Polar cap ring count (`integer >= 2`). */
  readonly capRings: number;
  /**
   * Optional minimum conic shoulder bound `rho_min` applied to the section layout.
   *
   * @exclusiveMinimum 0
   * @exclusiveMaximum 1
   */
  readonly leastShoulder?: number;
  /** Optional maximum phase-to-phase tangent turn (rad > 0) enabled when any stored shoulder lies below `leastShoulder`. */
  readonly corneredPhaseTurnRad?: number;
  /** Optional bisection iteration count for solving `from` (default `60`). */
  readonly halvings?: number;
}
