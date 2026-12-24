import type { AutoMovieHumanoidBone } from "../../../skeleton/AutoMovieHumanoidBone";
import type { IAutoMovieMotionPropWear } from "./IAutoMovieMotionPropWear";

/**
 * A binding to another of the wearer's bones, such as the other wrist.
 *
 * @todo Waits for the engine to derive a contact from two shapes and their
 *   materials. Then the contact's shape and its free directions replace this
 *   type.
 */
export interface IAutoMovieMotionPropWearBone
  extends IAutoMovieMotionPropWear.ISlack {
  /** Discriminant of a binding to a second bone. */
  type: "bone";
  /**
   * The wearer's other bound bone, such as the other wrist; absent when the
   * prop binds to a target.
   */
  bone: AutoMovieHumanoidBone;

  /** Never present: a bone binding names no scene target. */
  target?: never;
}
