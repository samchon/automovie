import type { AutoMovieVector3Tuple } from "../../geometry/primitive/AutoMovieVector3Tuple";

/** The `kind: "monotone"` variant of `IConstraint`. */
export interface IAutoMovieHumanArmCurveSpecConstraintMonotone {
  /**
   * The coordinate along the unit `axis` (spec frame) is monotone over
   * the parameter `interval`: "increasing" or "decreasing" in the curve's
   * own parameter direction.
   */
  kind: "monotone";
  /**
   * Direction along which the extremum or monotonicity is tested in the
   * declared frame.
   */
  axis: AutoMovieVector3Tuple;
  /** Which extremum or direction of monotonic change the curve must have. */
  sense: "increasing" | "decreasing";
  /**
   * Inclusive interval of the curve's declared parameter on which this
   * constraint applies.
   */
  interval: [number, number];
}
