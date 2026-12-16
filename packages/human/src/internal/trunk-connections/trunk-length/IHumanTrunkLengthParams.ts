import type { IHumanTrunkLengthAnchor } from "./IHumanTrunkLengthAnchor";
import type { IHumanTrunkLengthNeckTop } from "./IHumanTrunkLengthNeckTop";

/**
 * Injectable parameters defining the C2 landmark-covariation axial station map
 * along the straight trunk-neck-head path and the oblique neck-top relief nets.
 *
 * Mathematical and anatomical basis:
 * - Landmark covariation corners (`anchors`) follow anthropometric linear
 *   regressions of trunk landmark heights on trochanterion-to-suprasternale
 *   length (`Source`: ANSUR II), rounded over `windowMm` with C2 quartic
 *   ramps (`humanPathRunsRounded`) so the pelvis below the hip centres and the
 *   craniofacial region below `vaultStationMm` remain rigid.
 * - Oblique neck stretch combines a level ramp to `neckTop.side` with anterior
 *   and posterior C2 bicubic quasi-interpolant relief nets matching each
 *   phase's true termination height (`Derived` quasi-interpolation from
 *   `Own`/`ESTIMATE` neck-top stations).
 *
 * Provisional status: reference station datums, vault threshold, rounding
 * window, and oblique neck-top stations are single-specimen or single-sex
 * priors (`Own` / `ESTIMATE`) until multi-subject skeletal calibration
 * supplies sex- and stature-dependent covariates.
 */
export interface IHumanTrunkLengthParams {
  /** Reference station of the hip centres' midpoint (pelvis origin), mm. */
  readonly hipStationMm: number;
  /** Reference station of suprasternale (thorax origin), mm. */
  readonly suprasternaleStationMm: number;
  /** Reference station of the bitragion midpoint (head origin), mm. */
  readonly bitragionStationMm: number;
  /** Reference total length of the trunk-to-crown axis, mm. */
  readonly endStationMm: number;
  /** Reference station above the ears where cranial vault height stretch begins, mm. */
  readonly vaultStationMm: number;
  /**
   * Half-width of C2 corner-rounding transition at each landmark corner, mm (positive).
   *
   * @exclusiveMinimum 0
   */
  readonly windowMm: number;
  /** Ordered landmark covariation anchors strictly between hip and suprasternale. */
  readonly anchors: readonly IHumanTrunkLengthAnchor[];
  /** Oblique neck-top station profile around the trunk phase. */
  readonly neckTop: IHumanTrunkLengthNeckTop;
  /**
   * Control-grid station spacing for oblique neck relief nets, mm (positive).
   *
   * @exclusiveMinimum 0
   */
  readonly reliefStationSpacingMm: number;
  /**
   * Control-grid phase spacing for oblique neck relief nets, radians (positive).
   *
   * @exclusiveMinimum 0
   */
  readonly reliefPhaseSpacingRad: number;
}
