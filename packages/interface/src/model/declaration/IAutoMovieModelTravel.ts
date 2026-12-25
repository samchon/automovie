import type { IAutoMovieRigCoordinate } from "../../rig/IAutoMovieRigCoordinate";

/**
 * Copies that run along the course they stand on, all by one coordinate: the links of a chain
 * or a track, the steps of an escalator, the slats of a belt, the leaves of a sectional door.
 *
 * On an `oval` and a `path` all copies go by the same way along the course, so each keeps its
 * distance from the others. On any other course each copy goes from its own place to that of
 * the next one, and so on, straight between two places and turning evenly. Its parts, joints
 * and sites go with it. On a closed course it goes round without end. On an open one it stops
 * at the end, and the other way at the start; a `path` may go on beyond its last copy, and
 * `places` may list more of them than there are copies.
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
   * How far that coordinate goes while each copy takes the place of the next one, in its
   * own unit and not 0: 360 degrees over the number of teeth for a chain on its wheel, the
   * pitch in metres for a slide. A negative value runs them backward.
   */
  step: number;

  /**
   * States that the last of the `places` lies before the first one again. A `circle` and an
   * `oval` are closed by themselves, and a `path` says it of itself.
   */
  closed?: true;
}
