import type { IAutoMovieTransform } from "../geometry/primitive/IAutoMovieTransform";
import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieAffordanceFace } from "./IAutoMovieAffordanceFace";

/** Where a contact of a compiled model lies, and what carries it. */
export interface IAutoMovieAffordancePlace<
  Id extends string = string,
> extends IAutoMovieAffordanceFace<Id> {
  /**
   * The contact frame in model-local space: `translation` is the contact point,
   * `rotation` orients it with `+Y` out of the face or the mouth.
   * Seating aligns two frames coincident.
   *
   * A `surface` showing a picture, sign or label lies on the outer surface; a
   * reader on its `+Y` side sees local `+X` to the right and local `-Z` toward
   * the top.
   */
  frame: IAutoMovieTransform;

  /**
   * Points of a support in the XZ plane of the frame, in any order, or `null` for
   * none; `y` is ignored. Their convex hull is its surface.
   *
   * @minItems 3
   */
  extent: IAutoMovieVector3[] | null;

  /**
   * Id of the joint of this model that carries it; its frame moves rigidly with that
   * travel, as a door's handle rides its hinge, and so do the `parts` of a joint. The
   * `rides` chain must not cycle. Absent, it is fixed in the model.
   */
  rides?: string;
}
