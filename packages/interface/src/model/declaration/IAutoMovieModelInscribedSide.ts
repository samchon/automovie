/**
 * Side in metres of the largest rectangle of given proportions inside a circle.
 *
 * A round floor of diameter `d` clears a square of side `d / sqrt(2)`, which is
 * the inner space of a round pot.
 */
export interface IAutoMovieModelInscribedSide<
  Dimension extends string = string,
> {
  readonly type: "inscribed-side";

  /** Positive diameter of the circle in metres. */
  readonly diameter: Dimension;

  /**
   * The other side divided by the reported side. Use 1 for a square.
   *
   * @exclusiveMinimum 0
   */
  readonly ratio: number;
}
