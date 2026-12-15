/** The `kind: "heading"` variant of `IVariable`. */
export interface IAutoMovieMotionHumanJacobianVariableHeading {
  /**
   * Differentiated coordinate family: root translation, root heading or a
   * clinical joint angle.
   */
  kind: "heading";
  /**
   * Coordinate axis within that family: x/y/z metres, yaw/pitch/roll degrees,
   * or clinical joint tuple index 0/1/2.
   */
  axis: "yaw" | "pitch" | "roll";
}
