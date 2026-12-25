/** Numerical observations shared by strict-piece and cubic length readers. */
export namespace IAutoMovieCurveLengthQuadrature64 {
  /**
   * Length of original derivatives in millimetres per source parameter unit,
   * each part of a piece halved until halving moves it no more than permitted. The strict piece reader requests
   * endpoint checks as well as interior nodes. The cubic reader uses interior
   * nodes. Arithmetic flags accompany the sums so each reader can apply its own
   * admission policy. Callback exceptions propagate. A feature
   * narrower than the nodes of a part and of its halves can escape both.
   */
  export interface IMeasureResult {
    /** Sum over the halved parts, mm. */
    lengthMm: number;
    /** Sum of the differences between each part and its halves, mm. */
    differenceMm: number;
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
