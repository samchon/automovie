/**
 * Input buffers and measurement parameters for positional incidence and
 * optional triangle aspect classification.
 */
export namespace IAutoMovieMeasureMeshDefects {
  /**
   * Borrowed packed XYZ positions and optional explicit triangle indices, using
   * one coordinate frame and unit. Use finite coordinates and whole
   * in-range indices.
   *
   * A vertex within the weld distance of an earlier one along each axis stands
   * at the same point. Triangles with fewer than three points contribute no
   * edges. The measure reports sliver
   * aspect from the stored positions of triangles on distinct points.
   *
   * The output is ordered by the first triangle carrying a defect. Within one
   * triangle, its own defect precedes its reported edges in stored corner
   * order. An edge is reported at most once. The operation checks complete XYZ
   * and triangle triples and caps source vertices at 94,906,265 so packed edge
   * keys stay exact.
   */
  export interface IMesh {
    /**
     * Borrowed finite xyz components, three per vertex.
     */
    positions: ArrayLike<number>;

    /**
     * Borrowed zero-based whole triangle corner ordinals or null for
     * consecutive triples of vertices. Empty buffers describe an empty mesh.
     */
    indices: ArrayLike<number> | null;
  }

  /**
   * Optional weld distance and dimensionless triangle aspect
   * threshold. Supply finite positive values.
   */
  export interface IOptions {
    /**
     * Positive distance in the unit of the positions within which two vertices
     * are one point. Omission uses the rounding of the positions themselves,
     * 1e-12 of the largest coordinate.
     *
     * @exclusiveMinimum 0
     */
    weld?: number;

    /**
     * Positive finite dimensionless longest-edge-to-altitude threshold.
     * Omission disables sliver classification.
     *
     * For three distinct points, the threshold compares against the
     * longest stored edge divided by its altitude. Collinear stored corners
     * yield an infinite aspect.
     *
     * @exclusiveMinimum 0
     */
    sliver?: number;
  }
}
