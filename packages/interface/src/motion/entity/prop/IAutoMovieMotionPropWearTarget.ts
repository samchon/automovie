import type { IAutoMovieMotionTarget } from "../../target/IAutoMovieMotionTarget";
import type { IAutoMovieMotionPropWear } from "./IAutoMovieMotionPropWear";

/**
 * A binding to a scene point, such as a chair's back.
 *
 * @todo Waits for the engine to derive a contact from two shapes and their
 *   materials. Then the contact's shape and its free directions replace this
 *   type.
 */
export interface IAutoMovieMotionPropWearTarget
  extends IAutoMovieMotionPropWear.ISlack {
  /** Discriminant of a binding to a scene target. */
  type: "target";
  /**
   * The scene point the worn bone is bound to, such as a chair's back; absent
   * when the prop binds a second bone.
   */
  target: IAutoMovieMotionTarget;

  /** Never present: a target binding names no second bone. */
  bone?: never;
}
