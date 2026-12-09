/**
 * Injectable parameters locating the thin-plate fairing fill over the
 * inframammary band fan where port columns converge.
 *
 * Provisional status: single-specimen band-address coordinates and fill radius
 * (`Own` / `ESTIMATE`); replace once inframammary crease geometry is solved
 * directly from bust-point and underbust-fold measurements.
 */
export interface IHumanBreastFanFillParams {
  /** Normalized station share along the mammary port band span (in [0, 1]). */
  readonly stationShare: number;
  /** Angular phase address on the positive-side mammary band, radians. */
  readonly phase: number;
  /** Thin-plate fairing disk radius, mm (positive). */
  readonly radiusMm: number;
}
