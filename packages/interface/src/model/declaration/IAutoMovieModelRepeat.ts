import type { IAutoMovieModelAnchor } from "./IAutoMovieModelAnchor";
import type { IAutoMovieModelCourseCircle } from "./IAutoMovieModelCourseCircle";
import type { IAutoMovieModelCourseLine } from "./IAutoMovieModelCourseLine";
import type { IAutoMovieModelCourseOval } from "./IAutoMovieModelCourseOval";

/**
 * Parts repeated at equal steps along a course: the slats of a crib, the legs of
 * a stand, the posts of a rail with the bars between them.
 *
 * Each copy has a frame of its own, the frame of `at` moved and turned as its
 * course states. An anchor of a repeated part with `part: null` is read in that
 * frame, and one that names another repeated part reads the same copy of it.
 * Directions stated in the model's axes stay the model's.
 *
 * The copies of `post` are the parts `post-0`, `post-1` and so on, which other
 * parts, joints and sites name. A connection whose child is repeated is repeated
 * with it, and a part without one stands on its copy's frame.
 *
 * Eight ribs round a shaft, each held 12 mm from its axis, are `{ parts:
 * ["rib"], at: { part: "shaft", align: { y: "max" } }, course: { type: "circle"
 * }, count: 8 }` beside the connection `{ parent: { part: null, offset: { z:
 * 0.012 } }, child: { part: "rib", align: { y: "max" } } }`.
 *
 * Follows `replicate` of MuJoCo's XML reference and the location lists of
 * build123d's `build_common.py`.
 */
export interface IAutoMovieModelRepeat {
  /**
   * Ids of the parts each copy holds.
   *
   * @minItems 1
   * @uniqueItems
   */
  parts: readonly string[];

  /** Where the course lies; the model's own frame when absent. */
  at?: IAutoMovieModelAnchor;

  /** The line the copies stand along. */
  course:
    | IAutoMovieModelCourseOval
    | IAutoMovieModelCourseCircle
    | IAutoMovieModelCourseLine;

  /**
   * How many copies stand on a `circle` or `line`.
   *
   * @type uint32
   * @minimum 1
   * @maximum 10000
   */
  count?: number;

  /**
   * Distance from one copy to the next, metres, along an `oval` or a `line`
   * without a `length`. Where the steps do not divide an oval, its last copy
   * stands nearer to the first than this.
   *
   * @exclusiveMinimum 0
   */
  spacing?: number;

  /**
   * Number of the first copy in the copies' names.
   *
   * @type uint32
   * @default 0
   */
  first?: number;
}
