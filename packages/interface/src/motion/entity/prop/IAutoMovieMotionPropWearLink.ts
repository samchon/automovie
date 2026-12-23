import type { IAutoMovieMotionPropWearBone } from "./IAutoMovieMotionPropWearBone";
import type { IAutoMovieMotionPropWearTarget } from "./IAutoMovieMotionPropWearTarget";

/**
 * The tagged second end of a binding; saved records omit the tag.
 *
 * @todo Waits for the engine to derive a contact from two shapes and their
 *   materials. Then the contact's shape and its free directions replace this
 *   type.
 */
export type IAutoMovieMotionPropWearLink =
  | IAutoMovieMotionPropWearBone
  | IAutoMovieMotionPropWearTarget;
