import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";

/**
 * An effector axis kept within a cone about a target axis (a gaze, a
 * pointing tool), its turn about that axis free.
 */
export interface IAutoMovieMotionGoalCone {
  /** The variant's tag. */
  type: "cone";
  /** The effector's axis, a unit vector in its own frame. */
  axis: IAutoMovieVector3;
  /** The cone's axis, a unit vector in the target frame. */
  target: IAutoMovieVector3;
  /** The cone's half angle, degrees. */
  degrees: number;
}
