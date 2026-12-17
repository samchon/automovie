import type { IAutoMovieVector3 } from "@automovie/interface";

import { makeOvalCourse } from "../internal/course-geometry/makeOvalCourse";
import { measureOvalCourse } from "../internal/course-geometry/measureOvalCourse";
import { placeOnOvalCourse } from "../internal/course-geometry/placeOnOvalCourse";
import { sampleOvalRailOvalCourse } from "../internal/course-geometry/sampleOvalRailOvalCourse";

/**
 * An oval racecourse run counter-clockwise with the inner rail on the runners'
 * left: two straights joined by two semicircular turns.
 *
 * Distance is measured along the rail from the start of the home straight. A
 * point `offset` metres out from the rail keeps the rail's distance parameter,
 * so a lane at that offset is `(radius + offset) / radius` times as long on a
 * turn as the rail.
 */
export namespace AutoMovieArchetypeOval {
  /** An oval's layout. */
  export interface IOval {
    /** The infield's middle on the floor, world metres. */
    centre: IAutoMovieVector3;

    /** The home straight's running direction, degrees about `+Y` from `+Z`. */
    heading: number;

    /**
     * Each straight's length, metres, positive.
     *
     * @exclusiveMinimum 0
     */
    straight: number;

    /**
     * The rail's radius on each turn, metres, positive.
     *
     * @exclusiveMinimum 0
     */
    radius: number;
  }

  /**
   * The oval about the origin of a lap at a turn radius, its home straight
   * toward `+Z`: the straights take what the two turns leave of the lap.
   *
   * @param lap The rail's length once round, metres, more than a full circle of
   *   the radius.
   * @param radius The rail's radius on each turn, metres, positive.
   * @returns The oval.
   */
  export function lapped(lap: number, radius: number): IOval {
    return makeOvalCourse(lap, radius);
  }

  /**
   * The rail's length once round, metres.
   *
   * @param oval The oval.
   * @returns Two straights and a full circle of the rail's radius.
   */
  export function length(oval: IOval): number {
    return measureOvalCourse(oval);
  }

  /**
   * The floor point at a rail distance and an offset out from the rail.
   *
   * @param oval The oval.
   * @param distance The rail distance, metres, taken round the oval.
   * @param offset The distance out from the rail, metres.
   * @returns The world point.
   */
  export function point(
    oval: IOval,
    distance: number,
    offset: number,
  ): IAutoMovieVector3 {
    return placeOnOvalCourse(oval, distance, offset);
  }

  /**
   * Points on the rail every `spacing` metres of it once round, the first at
   * the home straight's start.
   *
   * @param oval The oval.
   * @param spacing The distance between points, metres, positive; the last
   *   stretch is shorter when it does not divide the length.
   * @returns The points, without repeating the first.
   */
  export function rail(oval: IOval, spacing: number): IAutoMovieVector3[] {
    return sampleOvalRailOvalCourse(oval, spacing);
  }
}
