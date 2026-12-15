import type { AutoMovieVector3Tuple } from "../../geometry/primitive/AutoMovieVector3Tuple";

/** The `kind: "planar"` variant of `IConstraint`. */
export interface IAutoMovieHumanArmCurveSpecConstraintPlanar {
  /**
   * The closed curve lies in the plane through `origin` with unit
   * `normal`.
   */
  kind: "planar";
  /**
   * Point on the constraint plane in the curve's declared frame,
   * millimetres.
   */
  origin: AutoMovieVector3Tuple;
  /**
   * Plane normal in the curve's declared frame; its direction defines the
   * constraint plane.
   */
  normal: AutoMovieVector3Tuple;
}
