import type { IAutoMovieModelAnchor } from "./IAutoMovieModelAnchor";

/**
 * A list of places, one copy on each in their order: the holes of a cartridge
 * block, the feet of a table. Each copy's frame is its anchor's, turned as the
 * anchor is. A `count` below the length of the list fills its first places alone.
 *
 * The anchors are read as those outside a repeat are, so the repeat states no
 * `at`.
 *
 * Follows `Locations` of build123d's `build_common.py`.
 */
export interface IAutoMovieModelCoursePlaces {
  /** Discriminator. */
  type: "places";

  /**
   * Where the copies stand.
   *
   * @minItems 1
   */
  places: readonly IAutoMovieModelAnchor[];
}
