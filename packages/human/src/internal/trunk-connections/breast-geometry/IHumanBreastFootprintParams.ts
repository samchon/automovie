/**
 * Injectable parameters defining the piecewise half-ellipse mammary footprint
 * on the anterior chest wall in the breast's anatomical frame.
 *
 * Mathematical and anatomical basis:
 * - Two C1-joined half-ellipses share lateral half-width
 *   `half = lateralReachRatio * bustHalfSpanMm`, with inferior semi-axis
 *   `lower = max(minLowerReachMm, bustToFoldMm)` and superior semi-axis
 *   `upper = upperToLowerRatio * lower` (reflecting greater superior-pole
 *   extent above the bust point, `Source`: Gray 1918 anatomy; numeric ratios
 *   are `ESTIMATE` conventional priors until population surface profiles
 *   calibrate them).
 */
export interface IHumanBreastFootprintParams {
  /**
   * Superior-to-inferior pole reach ratio `upper / lower` (positive).
   *
   * @exclusiveMinimum 0
   */
  readonly upperToLowerRatio: number;
  /**
   * Lateral half-width as a fraction of bust-point distance from midline.
   *
   * @exclusiveMinimum 0
   * @maximum 1
   */
  readonly lateralReachRatio: number;
  /**
   * Minimum lower-pole reach floor preventing degenerate zero-height footprint, mm (positive).
   *
   * @exclusiveMinimum 0
   */
  readonly minLowerReachMm: number;
}
