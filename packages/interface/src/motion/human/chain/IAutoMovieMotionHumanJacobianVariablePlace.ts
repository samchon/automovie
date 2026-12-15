/** The `kind: "place"` variant of `IVariable`. */
export interface IAutoMovieMotionHumanJacobianVariablePlace {
  /**
   * Differentiated coordinate family: root translation, root heading or a
   * clinical joint angle.
   */
  kind: "place";
  /**
   * Coordinate axis within that family: x/y/z metres, yaw/pitch/roll degrees,
   * or clinical joint tuple index 0/1/2.
   */
  axis: "x" | "y" | "z";
}
