import type { IAutoMovieModelCourseCircle } from "../model/declaration/IAutoMovieModelCourseCircle";
import type { IAutoMovieModelCourseLine } from "../model/declaration/IAutoMovieModelCourseLine";
import type { IAutoMovieModelCourseOval } from "../model/declaration/IAutoMovieModelCourseOval";
import type { IAutoMovieModelCoursePath } from "../model/declaration/IAutoMovieModelCoursePath";
import type { IAutoMovieModelRepeat } from "../model/declaration/IAutoMovieModelRepeat";

/**
 * Repetition of a part occurrence along a geometric course, optionally driven along that
 * course by a local coordinate.
 *
 * Each occurrence receives a stable key and a frame placed by the course in
 * the enclosing use's frame. By default the keys count from `"0"`.
 */
export interface IAutoMoviePartCourse {
  /** Course geometry placing each occurrence's frame in the enclosing frame. */
  readonly shape:
    | IAutoMovieModelCourseCircle
    | IAutoMovieModelCourseLine
    | IAutoMovieModelCourseOval
    | IAutoMovieModelCoursePath;

  /**
   * Number of occurrences generated along the course. Required on `"circle"`; optional on
   * `"line"`, `"oval"` and `"path"` when {@link spacing} determines the count. Zero builds
   * no occurrence without a finding; negative, fractional or oversized counts build none
   * and report one finding at the count.
   *
   * @type uint32
   * @minimum 0
   */
  readonly count?: number;

  /**
   * Distance between neighbouring occurrences in metres, or a bound (`most` / `least`) that
   * chooses equal steps over a `"line"`, `"oval"` or `"path"`. Absent when {@link count}
   * alone determines placement.
   */
  readonly spacing?: IAutoMovieModelRepeat["spacing"];

  /**
   * Step multiples along a `"line"` in units of {@link spacing}, cycling from the first
   * interval when exhausted. Only valid with `"line"`, `count`, and a numeric `spacing`.
   *
   * @minItems 1
   */
  readonly pattern?: readonly number[];

  /**
   * Explicit unique copy keys in course order, addressing copies via
   * `IAutoMoviePartRef.key`. Cannot be combined with {@link first}.
   *
   * @uniqueItems
   */
  readonly keys?: readonly string[];

  /**
   * Number the copies from this nonnegative safe integer. Copy i has the
   * decimal key of `first + i`, also a safe integer. Append the key directly
   * to the use name, so `picket-` with first 1 begins at `picket-1`. Names
   * must be unique among siblings. Absent, keep the bracketed `use[key]`.
   * Cannot be combined with {@link keys}.
   *
   * @minimum 0
   */
  readonly first?: number;

  /**
   * Optional motion carrying every occurrence evenly along the course as a local coordinate
   * changes. Absent, each occurrence remains fixed at its course frame.
   */
  readonly travels?: IAutoMoviePartCourse.ITravel;
}

export namespace IAutoMoviePartCourse {
  /**
   * Motion law advancing all occurrences along their course by one local coordinate, such as
   * a belt, chain, track or step loop.
   */
  export interface ITravel {
    /** Local joint key or channel name in the enclosing assembly driving the travel. */
    readonly by: string;

    /**
     * Coordinate increment (degrees for a hinge, metres for a slide, or channel units) over
     * which each occurrence advances to the next occurrence's place; nonzero. Negative values
     * reverse travel direction. With `"distance"`, one unit of the coordinate
     * advances each occurrence by one metre along the course, independently
     * of how far apart the occurrences are.
     */
    readonly step: number | "distance";

    /**
     * Loops the last occurrence back to the first when the course shape does not already
     * state closure. `"circle"`, `"oval"` and closed `"path"` shapes are inherently closed.
     */
    readonly closed?: true;
  }
}
