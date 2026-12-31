/** Numerical observations of derivative quadrature. */
export namespace IAutoMovieCurveLengthQuadrature64 {
  /**
   * Integral of physical speed in millimetres. Callback exceptions propagate.
   * A feature between nodes can escape both sampled rules. Only the separate
   * interval enclosure can certify their error.
   */
  export interface IMeasureResult {
    /** Sum over the halved parts, mm. */
    lengthMm: number;
    /** Sum of the differences between each part and its halves, mm. */
    differenceMm: number;
    /** Error of the published sum enclosed from all panels in mm, or null without a finite enclosure. */
    errorBoundMm: number | null;
    /** A supplied speed interval was negative or out of order. */
    invalidSpeedBounds: boolean;
    /** A requested derivative's norm overflowed binary64. */
    overflowedDerivative: boolean;
    /** A positive speed produced a zero weighted contribution. */
    underflowingContribution: boolean;
    /** A weighted contribution overflowed binary64. */
    overflowedContribution: boolean;
    /** A mapped node was not strictly inside its panel. */
    collapsedNode: boolean;
  }
}
