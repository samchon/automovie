/**
 * Equal turns about the `+Y` of the repeat's frame, all the way round: the legs
 * of a stand, the feathers of a shuttlecock.
 *
 * Each copy's frame keeps the centre and is turned by its share of the circle,
 * the first not at all. The part's own anchors give its distance from the axis.
 *
 * Follows `PolarLocations` of build123d's `build_common.py`.
 */
export interface IAutoMovieModelCourseCircle {
  /** Discriminator. */
  type: "circle";

  /**
   * Turns the copies clockwise seen from the tip of `+Y`; counterclockwise when
   * absent.
   */
  clockwise?: boolean;
}
