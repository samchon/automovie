import type { IAutoMovieQuaternion } from "../geometry/primitive/IAutoMovieQuaternion";
import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/** Where one organ of a grown plant stands, in the recipe's frame. */
export interface IAutoMoviePlantingOrganPlace {
  /** Stable identity within the plant. */
  id: string;

  /** Id of the branch that bears it. */
  branch: string;

  /**
   * Position of the organ's middle; its base lies half its length back along its
   * `+y`.
   */
  translation: IAutoMovieVector3;

  /**
   * Unit quaternion in glTF `(x, y, z, w)` order. The organ's `+y` runs from base
   * to tip. With an `attachment`, its `+z` is the upper face, which looks toward
   * the twig's tip.
   */
  rotation: IAutoMovieQuaternion;

  /** Scale of the organ's mesh on each axis; each strictly positive. */
  scale: IAutoMovieVector3;
}
