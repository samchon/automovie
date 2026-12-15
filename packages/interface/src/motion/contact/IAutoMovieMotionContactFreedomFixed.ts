/**
 * Holds the whole frame: the limb takes exactly the goal's rotation, as a
 * tool clamped in the hand or a glued contact does.
 *
 * Declare it where the hand must keep the goal's rotation exactly. Without
 * any freedom the rotation is only weighed against the arm's comfort, and
 * the planner may leave a small turn where the wrist's range clamps it.
 */
export interface IAutoMovieMotionContactFreedomFixed {
  /** The variant's tag. */
  type: "fixed";
}
