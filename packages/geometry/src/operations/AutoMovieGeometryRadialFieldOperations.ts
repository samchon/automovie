import { integrateRadialField as internalIntegrateRadialField } from "../internal/radial-field/integrateRadialField";

export namespace AutoMovieGeometryRadialFieldOperations {
  /**
   * Integrate the strongest compact radial site field over a convex polygon.
   *
   * The caller supplies a dense finite polygon and at most 512 finite sphere
   * centres in one common length unit and an orthonormal plane frame. Site Z is
   * signed distance from the plane. The common radius is positive with
   * representable nonzero square. The field is the strongest positive (1 -
   * distance² / radius²) raised to power 2 or 3.
   *
   * Returns the unsigned footprint area, integrated scalar in squared units and
   * integrated planar gradient in length units. A degenerate footprint or an
   * empty field returns zero scalar and gradient. The caller owns convexity and
   * site selection. Estimates use binary64 arithmetic.
   *
   * @throws Error for invalid input or unrepresentable geometry arithmetic.
   */
  export const integrateRadialField = internalIntegrateRadialField;
}
