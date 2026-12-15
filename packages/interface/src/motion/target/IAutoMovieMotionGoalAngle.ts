/** A turn within an angle of the goal's, about any axis. */
export interface IAutoMovieMotionGoalAngle {
  /** The variant's tag. */
  type: "angle";
  /** The largest angle, degrees. */
  degrees: number;
}
