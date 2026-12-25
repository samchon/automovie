import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieModelPlaceContact } from "./IAutoMovieModelPlaceContact";
import type { IAutoMovieModelPlaceSurface } from "./IAutoMovieModelPlaceSurface";

/** A contact with its surface and its sizes in its own frame. */
export interface IAutoMovieModelPlaceFace<
  Id extends string = string,
> extends IAutoMovieModelPlaceContact<Id> {
  /**
   * The surface at which it touches, `+Y` outward. The rig takes it as it is.
   * Absent, it is a patch of the stated corners or sizes, else the face that the
   * carrying part has in the plane of the contact, else a point; a warning names a
   * contact that comes to the last two.
   */
  surface?: IAutoMovieModelPlaceSurface;

  /**
   * Thickness along the frame's `Z` of what closes on it has to go round, metres,
   * such as the diameter of a bar whose length runs along `+X`. Absent, it is
   * unknown.
   *
   * @exclusiveMinimum 0
   */
  aperture?: number;

  /**
   * Size along the frame's `Z`, metres, centred on it unless a `surface` says
   * where it lies.
   *
   * @exclusiveMinimum 0
   */
  depth?: number;

  /**
   * Length along the frame's `+X`, metres, centred on it.
   *
   * @exclusiveMinimum 0
   */
  length?: number;

  /**
   * Size along the frame's `+X`, metres, centred on it.
   *
   * @exclusiveMinimum 0
   */
  width?: number;

  /**
   * Drawable outline in the frame's XZ plane, metres; `y` is ignored. A simple
   * polygon of at least three points within the `width` by `depth` rectangle;
   * surface graphics are clipped to it. Absent, the outline is the whole rectangle.
   *
   * @minItems 3
   */
  outline?: IAutoMovieVector3[];

  /**
   * Clear height along the frame's `+Y`, metres, of an opening or a room that
   * stands on the frame.
   *
   * @exclusiveMinimum 0
   */
  height?: number;

  /**
   * Radius, metres: with a `length`, of the round body along `+X`; without one, of
   * a disc or a rim in the XZ plane. For an `endless` joint, the arm from its axis along
   * `+X`.
   *
   * @exclusiveMinimum 0
   */
  radius?: number;
}
