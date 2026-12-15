import type { AutoMovieVector3Tuple } from "../../geometry/primitive/AutoMovieVector3Tuple";

/** The `kind: "tangent"` variant of `IConstraint`. */
export interface IAutoMovieHumanArmCurveSpecConstraintTangent {
  /**
   * Where the curve passes the named datum, its tangent is parallel to
   * `direction` with the same sense (G1 to that direction). `direction`
   * is a unit vector in the spec's frame; its length carries no speed.
   */
  kind: "tangent";
  /** Name of the previously declared datum that constrains this curve. */
  datum: string;
  /**
   * Tangent direction in the curve's declared frame, with magnitude
   * ignored by the directional constraint.
   */
  direction: AutoMovieVector3Tuple;
}
