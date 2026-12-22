/** Per-piece and combined signed distances (metres) from query points to the 3-piece deformed tongue hull. */
export interface IHumanTongueHullGuardResult {
  /** Combined minimum signed distance across valid tongue pieces per query point (negative inside tongue). */
  readonly distances: Float64Array;

  /** Signed distances per query point for each anatomical tongue piece. */
  readonly pieceDistances: {
    readonly tongue_back: Float64Array;
    readonly tongue_middle: Float64Array;
    readonly tongue_tip: Float64Array;
  };

  /** Smallest combined signed distance across all query points (`Infinity` when empty or all degenerate). */
  readonly minimumDistance: number;

  /**
   * Number of query points whose combined signed distance is below `clearance`.
   *
   * @minimum 0
   * @multipleOf 1
   */
  readonly contactCount: number;
}
