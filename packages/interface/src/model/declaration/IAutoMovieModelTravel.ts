import type { IAutoMovieRigCoordinate } from "../../rig/IAutoMovieRigCoordinate";

/**
 * Copies that run along the course they stand on, all by one coordinate: the links of a chain
 * or a track, the steps of an escalator, the slats of a belt, the leaves of a sectional door.
 *
 * On an `oval` or `path` the copies keep their spacing along the course unless they
 * share ends. With `sharedEnds` they keep their chord lengths instead.
 * On any other course each copy moves straight from one place to the next,
 * turning evenly between them. Its parts, joints and sites go with it.
 * A closed course loops. On an open course travel stops at either end.
 * A `path` may go on beyond its last copy, and `places` may list more
 * places than there are copies.
 *
 * The copies ride what the `at` of the repeat, or the first of its `places`, stands on. Their
 * joints are `<id><number>-x`, `-y`, `-z` and `-turn`, each only where the course needs it.
 */
export interface IAutoMovieModelTravel {
  /** What the ids of the copies' joints start with. */
  id: string;

  /** A joint, a share or a channel of the model that moves them. */
  by: IAutoMovieRigCoordinate;

  /**
   * How far each copy travels as the driving coordinate changes.
   *
   * A finite nonzero number gives the change in the coordinate's own unit
   * for one pitch on an `oval` or `path`, or one place on any other course.
   * A negative step reverses travel. Use a number for a `circle`, whose
   * frames turn about a common origin.
   *
   * With `sharedEnds`, travel moves the first rear end along the path by
   * one `link` per numeric step or one metre per unit with `"distance"`.
   * The other ends follow in order.
   *
   * Otherwise numeric `spacing` fixes the pitch. If it does not divide the lap of an
   * `oval` or a closed `path`, the last copy crosses the shorter gap to the
   * first and continues past it within one step. With `count` alone or a
   * `most` or `least` bound, the pitch is the equal spacing along the course.
   *
   * With `"distance"`, one coordinate unit advances each independent copy
   * one metre along the `oval` or `path`, or straight between successive
   * frame origins elsewhere.
   * Only `"distance"` requires distinct origins for each straight move,
   * including the return to the start.
   */
  step: number | "distance";

  /**
   * Close an open course with a straight return from the last place to the first.
   *
   * On an open `path`, return from the last copy and skip any unused tail.
   * Omit this option with `sharedEnds`.
   * On `places`, return from the last listed place. The return takes one
   * numeric step or its length in metres with `"distance"`. A `circle`,
   * an `oval` and a closed `path` already loop.
   */
  closed?: true;
}
