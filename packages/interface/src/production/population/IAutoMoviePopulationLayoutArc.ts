import type { IAutoMoviePopulationDressing } from "./IAutoMoviePopulationDressing";

/** Members spread evenly over an arc about the anchor, whose middle lies on +Z. */
export interface IAutoMoviePopulationLayoutArc {
  /** The members stand on an arc. */
  kind: "arc";

  /**
   * Radius of the arc, metres.
   *
   * @exclusiveMinimum 0
   */
  radius: number;

  /**
   * Angle from the first member to the last, degrees.
   *
   * @maximum 360
   * @exclusiveMinimum 0
   */
  arcDegrees: number;

  /** How far a member may stand off its place; exact places when absent. */
  dressing?: IAutoMoviePopulationDressing;
}
