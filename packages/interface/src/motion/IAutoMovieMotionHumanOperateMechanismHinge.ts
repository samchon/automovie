import type { IAutoMovieMotionTarget } from "./IAutoMovieMotionTarget";

/** The `kind: "hinge"` variant of `Mechanism`. */
export interface IAutoMovieMotionHumanOperateMechanismHinge {
  /**
   * A leaf swung about its hinge line by its handle: a door, a lid, a gun's
   * cock.
   */
  kind: "hinge";
  /** The handle, its normal out of the leaf toward the hand. */
  at: IAutoMovieMotionTarget;
  /**
   * A point on a vertical hinge line, a door's. Absent, the line is the
   * operated prop's own hinge articulation
   * (`IAutoMovieMotionHumanOperateDrive.IPart.line`): its point and its `+Y`
   * axis, however it lies, a cock's cross pin.
   */
  hinge?: IAutoMovieMotionTarget;
  /** How far the leaf swings, degrees; positive pulls it toward the hand. */
  swing: number;
}
