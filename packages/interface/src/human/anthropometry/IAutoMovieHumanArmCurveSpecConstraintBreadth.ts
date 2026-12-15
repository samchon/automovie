import type { AutoMovieVector3Tuple } from "../../geometry/primitive/AutoMovieVector3Tuple";
import type { IAutoMovieHumanArmCurveSpec } from "../limb/IAutoMovieHumanArmCurveSpec";

/** The `kind: "breadth"` variant of `IConstraint`. */
export interface IAutoMovieHumanArmCurveSpecConstraintBreadth {
  /** The closed curve's extent along `direction` equals `length`. */
  kind: "breadth";
  /**
   * Tangent direction in the curve's declared frame, with magnitude
   * ignored by the directional constraint.
   */
  direction: AutoMovieVector3Tuple;
  /** Required geometric distance or arc length, millimetres. */
  length: number;
  /** Measurement or construction provenance for this required distance. */
  source: IAutoMovieHumanArmCurveSpec.ISource;
}
