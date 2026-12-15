import type { AutoMovieVector3Tuple } from "../../geometry/primitive/AutoMovieVector3Tuple";

/** The `kind: "curvature-sign"` variant of `IConstraint`. */
export interface IAutoMovieHumanArmCurveSpecConstraintCurvatureSign {
  /**
   * The signed curvature of the curve projected on the plane with unit
   * `normal` (spec frame) keeps `sign` over the parameter `interval`: +1
   * turns counter-clockwise about `normal`, -1 clockwise. A straight
   * interval satisfies neither sign.
   */
  kind: "curvature-sign";
  /**
   * Plane normal in the curve's declared frame; its direction defines the
   * constraint plane.
   */
  normal: AutoMovieVector3Tuple;
  /**
   * Required signed curvature orientation relative to the declared
   * normal.
   */
  sign: 1 | -1;
  /**
   * Inclusive interval of the curve's declared parameter on which this
   * constraint applies.
   */
  interval: [number, number];
}
