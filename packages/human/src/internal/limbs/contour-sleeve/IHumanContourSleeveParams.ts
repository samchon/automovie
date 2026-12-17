/**
 * Injectable coordinate-chart conversion parameters for tessellating a closed
 * limb sleeve between ordered contour rings (`buildHumanContourSleeve`).
 *
 * Mathematical basis (`Derived` affine coordinate chart):
 * - Scales vertex coordinates by `unitScale > 0` (e.g., `0.001` to map
 *   millimetres to metres) and applies handedness sign `zSign in {1, -1}` on
 *   the lateral Z axis for contour-strip tessellation while preserving exact
 *   original vertex coordinates in the output mesh.
 */
export interface IHumanContourSleeveParams {
  /**
   * Positive coordinate scale factor applied in the tessellation chart (e.g., `0.001` for mm to m).
   *
   * @exclusiveMinimum 0
   */
  readonly unitScale: number;
  /** Lateral Z-axis sign in the tessellation chart (`1` or `-1`). */
  readonly zSign: 1 | -1;
}
