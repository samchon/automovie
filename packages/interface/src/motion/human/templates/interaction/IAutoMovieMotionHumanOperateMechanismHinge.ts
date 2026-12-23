import type { IAutoMovieHingeResistance } from "../../../../model/IAutoMovieHingeResistance";
import type { IAutoMovieMotionTarget } from "../../../target/IAutoMovieMotionTarget";

/**
 * The `kind: "hinge"` variant of `Mechanism`.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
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
   * operated prop's own hinge through its articulation point along the local
   * `+Y` axis, including a horizontal cross pin.
   */
  hinge?: IAutoMovieMotionTarget;
  /** How far the leaf swings, degrees; positive pulls it toward the hand. */
  swing: number;

  /**
   * A force-limited stroke about the prop's native hinge. Leave `hinge` absent
   * when supplying a load. Use on a hinge whose other torques are negligible
   * over the stroke. Without a load the stroke follows the usual pace.
   */
  load?: IAutoMovieMotionHumanOperateMechanismHinge.ILoad;
}

export namespace IAutoMovieMotionHumanOperateMechanismHinge {
  /** A hinged assembly worked by a hand with a stated force budget. */
  export interface ILoad extends IAutoMovieHingeResistance {
    /** Maximum tangential force the hand can apply at the handle, in newtons. */
    maxForce: number;
  }
}
