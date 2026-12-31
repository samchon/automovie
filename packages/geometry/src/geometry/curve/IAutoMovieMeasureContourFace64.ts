/**
 * Independent source-space and published-space triangle degeneracy
 * measurements.
 */
export namespace IAutoMovieMeasureContourFace64 {
  /**
   * Twice the triangle area, measured independently in the source and output
   * frames. The metre computation converts each position before subtracting
   * edges. Rounding to metres can make corners collinear that are not so in
   * millimetres. Callers decide whether to retain or omit a triangle.
   */
  export interface IResult {
    /**
     * Length of (q-p) cross (r-p) in mm squared for supplied millimetre
     * vertices. It is zero exactly when they are collinear and Infinity when the
     * length exceeds binary64.
     */
    millimetresSquared: number;

    /**
     * Double area in metres squared after independently multiplying each
     * position by 0.001 before forming edges and their cross product. It is
     * zero exactly when the converted positions are collinear.
     */
    metresSquared: number;
  }
}
