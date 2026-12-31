import type { IAutoMovieRigCoordinate } from "../../rig/IAutoMovieRigCoordinate";
import type { IAutoMovieRigCoupling } from "../../rig/IAutoMovieRigCoupling";
import type { IAutoMovieRigCouplingSum } from "../../rig/IAutoMovieRigCouplingSum";
import type { IAutoMovieRigCouplingTable } from "../../rig/IAutoMovieRigCouplingTable";
import type { IAutoMovieModelAnchor } from "./IAutoMovieModelAnchor";
import type { IAutoMovieModelCoupling } from "./IAutoMovieModelCoupling";
import type { IAutoMovieModelCourseCircle } from "./IAutoMovieModelCourseCircle";
import type { IAutoMovieModelCourseHelix } from "./IAutoMovieModelCourseHelix";
import type { IAutoMovieModelCourseLine } from "./IAutoMovieModelCourseLine";
import type { IAutoMovieModelCourseOffset } from "./IAutoMovieModelCourseOffset";
import type { IAutoMovieModelCourseOval } from "./IAutoMovieModelCourseOval";
import type { IAutoMovieModelCoursePath } from "./IAutoMovieModelCoursePath";
import type { IAutoMovieModelCoursePlaces } from "./IAutoMovieModelCoursePlaces";
import type { IAutoMovieModelCourseSpan } from "./IAutoMovieModelCourseSpan";
import type { IAutoMovieModelJoint } from "./IAutoMovieModelJoint";
import type { IAutoMovieModelSite } from "./IAutoMovieModelSite";
import type { IAutoMovieModelTravel } from "./IAutoMovieModelTravel";

/**
 * Parts repeated along a course with their joints and sites: the slats of a
 * crib, the ribs of an umbrella, the posts of a rail with the bars between them.
 *
 * Each copy has a frame of its own, the frame of `at` moved and turned as its
 * course states. An anchor of a repeated part with `part: null` is read in that
 * frame, and one that names another repeated part reads the same copy of it.
 * Directions stated in the model's axes stay the model's. `copy` beside `part:
 * null` takes the next copy's frame or the one the course starts from: a window
 * that fills what its post leaves of each step runs from the post to `{ part:
 * null, copy: "next" }`.
 *
 * The copies of the part `post` are `post-0`, `post-1` and so on, which the rest
 * of the model names. A list of parts outside the repeat may name `post` itself and takes
 * every copy: the joint that carries a broom's head carries all its tufts. A connection whose child is repeated is repeated with it,
 * and a part without one stands on its copy's frame.
 *
 * Eight hinged ribs round a shaft, each held 12 mm from its axis, are `{ parts:
 * ["rib"], at: { part: "shaft", align: { y: "max" } }, course: { type: "circle"
 * }, count: 8, joints: [{ id: "rib", at: { part: "rib", align: { y: "max" } },
 * carries: ["rib"], ... }] }` beside the connection `{ parent: { part: null,
 * offset: { z: 0.012 } }, child: { part: "rib", align: { y: "max" } } }`.
 */
export interface IAutoMovieModelRepeat {
  /**
   * Ids of the parts each copy holds; absent where only joints or sites repeat,
   * as the sites along a trunk do.
   *
   * @uniqueItems
   */
  parts?: readonly string[];

  /**
   * The joints of one copy. The copies of `rib` are `rib0`, `rib1` and so on; in
   * them, the ids of these joints and sites and of the repeated parts read the
   * same copy.
   */
  joints?: readonly IAutoMovieModelJoint[];

  /** The sites of one copy, named as its joints are. */
  sites?: readonly IAutoMovieModelSite[];

  /**
   * The couplings of one copy, which join those of the model's rig. Their ids are copied as
   * those of the joints, and a joint outside the repeat keeps its name.
   *
   * A coordinate may name a joint of another copy by its `copy`. A copy whose coupling then
   * names a copy that does not exist, or would let a joint follow itself, has none. So all
   * doors that follow `{ of: "door", copy: "first" }` need no door of their own to lead them,
   * and a slat that lifts `{ of: "slat", copy: "next" }` lifts the whole stack.
   */
  couplings?: readonly IAutoMovieModelRepeat.ICoupling[];

  /**
   * Colors of the copies of a part by its id, one after the other and again from the start
   * when they run out, each as `IAutoMovieModelElement.color`: the squares of a board or the
   * stripes of an awning. A part that is not named keeps its own color.
   */
  colors?: Readonly<Record<string, readonly string[]>>;

  /** Where the course lies or starts; the model's own frame when absent. */
  at?: IAutoMovieModelAnchor;

  /** What the copies stand along. */
  course:
    | IAutoMovieModelCourseOval
    | IAutoMovieModelCourseCircle
    | IAutoMovieModelCourseHelix
    | IAutoMovieModelCourseOffset
    | IAutoMovieModelCourseLine
    | IAutoMovieModelCoursePath
    | IAutoMovieModelCoursePlaces
    | IAutoMovieModelCourseSpan;

  /**
   * How many copies the repeat makes. A `line` with a `length`, a `path` and an `oval` may
   * leave it to their `spacing`, and `places` to the length of their list. Every other
   * course asks for it. On a `path` and an `oval` it stands alone, for equal steps over the
   * whole course, or on an open `path` beside a distance as `spacing`.
   * A path with `sharedEnds` always requires a count and uses `link` as its pitch.
   *
   * @type uint32
   * @minimum 1
   */
  count?: number;

  /**
   * Repeat a counted `line` along a second axis of the frame of `at`.
   * Each row holds the whole line. Without `cross` there is just the
   * original course, with its original copy names.
   *
   * The row number precedes the copy number in each part name. With
   * the default numbering, the third copy in the second row of `post`
   * is `post-1-2`. For `colors`, advance one swatch for each row and
   * one for each position along the line, starting with the first swatch.
   */
  cross?: IAutoMovieModelRepeat.ICross;

  /**
   * Fill the remaining intervals of a line after omitting openings. Each
   * interval carries a centred box or, with `spacing.most`, equal cells of
   * at most that length. Omit `count` and `pattern`.
   */
  fill?: IAutoMovieModelRepeat.IFill;

  /**
   * From one copy to the next along an `oval`, a `path` or a `line`: a distance in
   * metres, or the `most` or `least` that equal steps over the whole course may measure,
   * on a line over its `length`. Where a distance does not divide a closed course, its last
   * copy stands nearer to the first than this. With `sharedEnds`, omit
   * `spacing` or give the straight length of the link.
   *
   * @exclusiveMinimum 0
   */
  spacing?:
    | number
    | IAutoMovieModelRepeat.IMost
    | IAutoMovieModelRepeat.ILeast;

  /**
   * Distances between neighbouring copies on a `line`, each as a multiple of
   * `spacing`, from the first pair on and again from the start when they run
   * out: the black keys from A sharp up are `[2, 1, 2, 1, 1]` white keys apart.
   * Beside a `count` and a `spacing` in metres.
   *
   * @minItems 1
   */
  pattern?: readonly number[];

  /**
   * Number of the first copy in the copies' names.
   *
   * @type uint32
   * @default 0
   */
  first?: number;

  /**
   * How far the number in the names goes up from one copy to the next: the left
   * leaves of a row of double doors are numbered from 0 by 2, the right ones
   * from 1 by 2.
   *
   * @type uint32
   * @minimum 1
   * @default 1
   */
  step?: number;

  /**
   * The number of every copy in its names, in place of `first` and `step`, where
   * they do not run on evenly: the keys that are white.
   *
   * @uniqueItems
   */
  numbers?: readonly number[];

  /**
   * What stands between a part's id and the number of its copy, as `sep` of
   * MuJoCo's `replicate` does; empty, the copies of `branch` are `branch0`,
   * `branch1` and so on, as those of joints and sites always are.
   *
   * @default "-"
   */
  separator?: string;

  /**
   * What follows the number in the names of the parts: with an empty `separator`
   * the copies of `bar` with the tail `Post` are `bar0Post`, `bar1Post` and so on.
   */
  tail?: string;

  /**
   * What follows the number in the names of the joints and sites: the copies of
   * the hinge `lip-` with the contact tail `-left` are `lip-0-left`, `lip-1-left`
   * and so on.
   */
  contactTail?: string;

  /**
   * Mass the whole model has for each copy, kilograms, as a rail is weighed by
   * the post. The sum over the copies is the model's mass and divides over all
   * its parts as a stated one does, so `physics` states no `mass`, `massPer` or
   * `density`.
   *
   * @minimum 0
   */
  mass?: number;

  /** What moves the copies along the course. Absent, each stays on its place. */
  travels?: IAutoMovieModelTravel;
}

/** Limits that give the number of copies. */
export namespace IAutoMovieModelRepeat {
  /** Rows of a counted line, starting at the repeat's frame. */
  export interface ICross {
    /** Axis of successive rows, distinct from the line's axis. */
    readonly along: IAutoMovieModelCourseLine["along"];

    /**
     * Number of rows, including the first.
     *
     * @type uint32
     * @minimum 1
     */
    readonly count: number;

    /**
     * Distance between consecutive rows in metres along the positive axis.
     *
     * @exclusiveMinimum 0
     */
    readonly spacing: number;

    /**
     * Number of the first row in copy names. The next row has the next integer.
     *
     * @type uint32
     * @default 0
     */
    readonly first?: number;
  }

  /** Intervals of a line that boxes fill. */
  export interface IFill {
    /**
     * Dimension of each box that takes its cell's length, in metres.
     * Omit to keep each part's shape. With start alignment a `copy: "next"`
     * anchor on the course lies at the cell's end, even at an opening.
     */
    readonly length?: "width" | "height" | "depth";

    /** Intervals to leave open, each a low and high distance along the line in metres. */
    readonly exclude?: readonly (readonly [number, number])[];

    /** Select the remaining intervals in order from zero, before dividing into cells. */
    readonly intervals?:
      | { readonly only: readonly number[]; readonly except?: never }
      | { readonly except: readonly number[]; readonly only?: never };
  }

  /** A tie between joints, in a form that names nothing of a rig but coordinates. */
  export type ICoupling =
    | IAutoMovieRigCouplingSum<ICoordinate>
    | IAutoMovieRigCouplingTable<ICoordinate>
    | Copied<Exclude<IAutoMovieModelCoupling, IAutoMovieRigCoupling>>;

  /** A coordinate of the model, or of one copy of a joint of the repeat. */
  export interface ICoordinate extends IAutoMovieRigCoordinate {
    /**
     * Which copy of a joint of the repeat it names. Absent, that of the copy itself.
     *
     * - `"next"` is the copy after that one. On an `oval` or a `circle` the last copy's next
     *   is the first, and on other courses it has none.
     * - `"first"` and `"last"` are those of the course.
     */
    readonly copy?: "next" | "first" | "last";
  }

  /** The fewest equal steps that are no longer than this. */
  export interface IMost {
    /**
     * Longest step, metres.
     *
     * @exclusiveMinimum 0
     */
    most: number;
  }

  /** The most equal steps that are no shorter than this. */
  export interface ILeast {
    /**
     * Shortest step, metres.
     *
     * @exclusiveMinimum 0
     */
    least: number;
  }

  /** The same mechanism, whose coordinates may name other copies. */
  type Copied<T> = T extends unknown
    ? Omit<T, "leader" | "follower"> & {
        readonly leader: ICoordinate;
        readonly follower: ICoordinate;
      }
    : never;
}
