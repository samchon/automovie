import type { IAutoMovieModelPlaceJoint } from "./IAutoMovieModelPlaceJoint";
import type { IAutoMovieModelPlaceSite } from "./IAutoMovieModelPlaceSite";

/**
 * A place of a compiled model that others touch, or a joint that moves its parts and has
 * such a place itself.
 *
 * It states where it lies, how large it is and what it bears. What touches it, and
 * how, is the matter of a motion, so any body whose own surface fits may use it: a
 * hand, a jaw, a hook or another object. A joint is the one with a `kind`.
 */
export type IAutoMovieModelPlace<Id extends string = string> =
  | IAutoMovieModelPlaceSite<Id>
  | IAutoMovieModelPlaceJoint<Id>;
