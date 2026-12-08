/**
 * Injectable parameters for C2-windowed geometric-mean rational-conic
 * curvature matching at a shared section anchor along a lofted limb wall.
 *
 * Mathematical basis (`Derived` law, `ESTIMATE` station window):
 * - At a G1 join between two rational quadratic Bezier arcs sharing anchor
 *   `P_k` and tangent line, endpoint curvatures are
 *   `kappa_- = T_- / w_-^2` and `kappa_+ = T_+ / w_+^2` where `w = rho / (1 - rho)`
 *   is the positive rational weight and `T = |det(Q - P_0, P_2 - Q)| / |leg|^3`
 *   depends solely on the control triangle (Farin, Curves and Surfaces for CAGD).
 * - Driving both endpoint curvatures to their geometric mean
 *   `kappa_* = sqrt(kappa_- * kappa_+)` in log-weight space over a C2 quintic
 *   plateau window `[startStationMm, enterStationMm, leaveStationMm, endStationMm]`
 *   eliminates circumferential curvature jumps while preserving all anchors,
 *   tangents, and control triangles.
 *
 * Provisional limitation: absolute station bounds (mm) are calibrated on a
 * single specimen's proximal limb rail (`ESTIMATE`); future revisions should
 * anchor the window to normalized anatomical landmarks (e.g. axillary fold
 * and deltoid tuberosity fractions along the humeral axis).
 */
export interface IHumanCurvatureMatchParams {
  /** Zero-based section anchor index where adjacent conic curvatures are equalized. */
  readonly anchor: number;
  /** Proximal fade-in start station where blend share leaves 0, mm. */
  readonly startStationMm: number;
  /** Proximal plateau entry station where blend share reaches 1, mm. */
  readonly enterStationMm: number;
  /** Distal plateau exit station where blend share begins fading back to 0, mm. */
  readonly leaveStationMm: number;
  /** Distal fade-out end station where blend share returns to 0, mm. */
  readonly endStationMm: number;
}
