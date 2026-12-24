import type { IAutoMovieMotionPropWearBone } from "./IAutoMovieMotionPropWearBone";
import type { IAutoMovieMotionPropWearTarget } from "./IAutoMovieMotionPropWearTarget";

/**
 * The second end of a binding.
 *
 * @todo Waits for the engine to derive a contact from two shapes and their
 *   materials. Then the contact's shape and its free directions replace this
 *   type.
 */
export type IAutoMovieMotionPropWearLink =
  | IAutoMovieMotionPropWearBone
  | IAutoMovieMotionPropWearTarget;
