import type { IHumanBreastAttachmentParams } from "./IHumanBreastAttachmentParams";
import type { IHumanBreastFanFillParams } from "./IHumanBreastFanFillParams";

/**
 * Injectable parameters controlling affine mammary projection scaling,
 * quasi-interpolant chest-wall relief nets, wall/mound attachment sharing,
 * and inframammary fan fairing.
 *
 * Mathematical and anatomical basis:
 * - Affine axial projection scaling `p -> p + (lambda - 1) w(s, t) h(s, t) a`
 *   preserves chest-wall base attachment while scaling anterior depth along
 *   the mound axis (`Source`: Zheng, Yu & Fan 2010, breast width follows
 *   underbust girth while depth follows cup).
 * - Radial fade `w` uses the C2 quintic smoothstep over `margin` times the
 *   port loop's radius, sampled onto a cubic quasi-interpolant relief grid of
 *   spacing `(netStationMm, netPhaseRad)` (`Derived` quasi-interpolation).
 */
export interface IHumanBreastProjectionParams {
  /** Outer radial fade width outside the port loop as a share of loop radius (positive). */
  readonly margin: number;
  /** Control-grid spacing along trunk station, mm (positive). */
  readonly netStationMm: number;
  /** Control-grid spacing along trunk phase, radians (positive). */
  readonly netPhaseRad: number;
  /** Chest-wall / mound attachment load-sharing controls. */
  readonly attachment: IHumanBreastAttachmentParams;
  /** Inframammary band fan thin-plate fairing controls. */
  readonly fanFill: IHumanBreastFanFillParams;
}
