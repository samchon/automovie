import type { AutoMovieModelSpace } from "./AutoMovieModelSpace";
import type { IAutoMovieModelAnchor } from "./IAutoMovieModelAnchor";

/**
 * The straight line from the repeat's frame to another anchor, such as from a
 * nut to a bridge. Its length is known only once both are placed, so the repeat
 * states a `count`. Each copy's frame is moved along it and not turned.
 *
 * Follows `distribute_locations` of build123d's `one_d.py` on a straight edge.
 */
export interface IAutoMovieModelCourseSpan {
  /** Discriminator. */
  type: "span";

  /** Where it ends; its orientation is ignored. */
  to: IAutoMovieModelAnchor;

  /**
   * How the copies share it.
   *
   * @default "between"
   */
  space?: AutoMovieModelSpace;
}
