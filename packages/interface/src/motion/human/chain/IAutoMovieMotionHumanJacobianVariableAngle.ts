import type { AutoMovieHumanoidBone } from "../../../skeleton/AutoMovieHumanoidBone";

/** The `kind: "angle"` variant of `IVariable`. */
export interface IAutoMovieMotionHumanJacobianVariableAngle {
  /**
   * Differentiated coordinate family: root translation, root heading or a
   * clinical joint angle.
   */
  kind: "angle";
  /** Bone whose clinical joint angle is differentiated. */
  bone: AutoMovieHumanoidBone;
  /**
   * Coordinate axis within that family: x/y/z metres, yaw/pitch/roll degrees,
   * or clinical joint tuple index 0/1/2.
   */
  axis: 0 | 1 | 2;
}
