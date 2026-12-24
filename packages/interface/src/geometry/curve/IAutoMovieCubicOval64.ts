/** The physical diameter result of measuring a cubic oval perimeter. */
export namespace IAutoMovieCubicOval64 {
  /**
   * Breadth and depth in millimetres for a cubic oval with supplied finite
   * positive girth and aspect ratio.
   *
   * Supply positive finite girth and ratio with representable positive
   * diameters. A computed diameter at or below zero is refused.
   */
  export interface IAxesBySimpsonResult {
    /**
     * Extent in millimetres of the normalized-and-scaled cubic oval along its
     * first axis.
     */
    breadthMm: number;

    /**
     * Extent in millimetres of the same cubic oval along its second axis.
     */
    depthMm: number;
  }
}
