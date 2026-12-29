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
  /**
   * Course geometry placing each occurrence's frame in the enclosing frame.
   * Required unless {@link chain} or {@link scatter} places each occurrence.
   */
  readonly shape?:
    | IAutoMovieModelCourseCircle
    | IAutoMovieModelCourseLine
    | IAutoMovieModelCourseOval
    | IAutoMovieModelCoursePath;

  /**
   * Number of occurrences generated along the course. Required on `"circle"` and on a
   * {@link chain} without {@link shape}; optional on `"line"`, `"oval"` and `"path"` when
   * {@link spacing} determines the count, and on {@link scatter} when {@link IScatter.density}
   * determines the candidate count. Zero builds no occurrence without a finding when
   * {@link least} is `0`; negative, fractional, below {@link least} or oversized counts build
   * none and report one finding at the count.
   *
   * @type uint32
   * @minimum 0
   */
  readonly count?: number;

  /**
   * Least valid authored copy count for this course. Defaults to `1` when absent; set `0`
   * when an empty group is valid without a finding, or `2` when at least two copies are
   * required.
   *
   * @type uint32
   * @minimum 0
   */
  readonly least?: number;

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
   * Optional dimensionless quantity name bound for each copy to `(first ?? 0) + i` with unit
   * `""`, readable by any expression inside the repeated part. Must not collide with an
   * existing dimension name in the enclosing draw.
   */
  readonly ordinal?: string;

  /**
   * Optional predecessor chain attaching copy `i` (`i >= 1`) by its port `to` onto copy
   * `i - 1`'s port `from` through {@link IChain.joint}. Copy 0 stands at the use's frame
   * (or its enclosing join / {@link shape} frame).
   */
  readonly chain?: IAutoMoviePartCourse.IChain;

  /**
   * Optional keyed surface scatter distributing occurrences uniformly by physical area
   * across one named face of a sibling occurrence in the enclosing assembly. Mutually
   * exclusive with {@link shape}, {@link chain}, {@link spacing}, {@link pattern} and
   * {@link travels}.
   */
  readonly scatter?: IAutoMoviePartCourse.IScatter;

  /**
   * Optional motion carrying every occurrence evenly along the course as a local coordinate
   * changes. Absent, each occurrence remains fixed at its course frame.
   */
  readonly travels?: IAutoMoviePartCourse.ITravel;
}

export namespace IAutoMoviePartCourse {
  /**
   * Keyed areal scatter placing occurrences across one named face of a sibling occurrence.
   *
   * Candidate keys are assigned across the target count before {@link exclude} filters
   * omitted keys, and every candidate draws its triangle, surface coordinates and optional
   * variations independently from its permanent key so removing one key never moves or
   * renumbers any surviving occurrence.
   */
  export interface IScatter {
    /** Local sibling occurrence key in the enclosing assembly's `uses` map bearing the target face. */
    readonly on: string;

    /** Named face on the target occurrence's geometry (trimmed holes excluded from sampled area). */
    readonly face: string;

    /**
     * Target areal density in occurrences per square metre (`1 / m^2`). Mutually exclusive
     * with {@link IAutoMoviePartCourse.count}; candidate count is derived from
     * `faceArea * density` under {@link rounding}.
     *
     * @exclusiveMinimum 0
     */
    readonly density?: number;

    /**
     * Rounding rule when `faceArea * density` is non-integral. Defaults to `"nearest"`.
     */
    readonly rounding?: "nearest" | "floor" | "ceil";

    /**
     * Optional explicit deterministic seed overriding enclosing use and assembly seeds.
     */
    readonly seed?: number;

    /**
     * Optional permanent candidate keys omitted after key assignment, without backfilling
     * or renumbering any surviving occurrence.
     *
     * @uniqueItems
     */
    readonly exclude?: readonly string[];

    /**
     * Optional symmetric uniform scale variation fraction in `[0, 1)`, drawn independently
     * per candidate key under its own field stream.
     *
     * @minimum 0
     * @exclusiveMaximum 1
     */
    readonly scaleVariation?: number;

    /**
     * Optional yaw rotation span in degrees about the face outward normal (`+Y`), drawn
     * independently per candidate key under its own field stream.
     *
     * @minimum 0
     */
    readonly yawDegrees?: number;
  }
  /**
   * Predecessor link attaching each copy `i >= 1` by port {@link to} onto copy `i - 1`'s
   * port {@link from}.
   */
  export interface IChain {
    /** Port on the predecessor copy (`i - 1`). */
    readonly from: string;

    /** Port on the successor copy (`i`) mounted onto the predecessor's {@link from} port. */
    readonly to: string;

    /**
     * Join connecting each consecutive pair. Absent, a fixed join attaches them rigidly.
     */
    readonly joint?: IChainJoint;

    /**
     * Public control name prefix for each articulated chain join, published as
     * `${control}${prevKey}` (for example `fold1` through `foldN-1` when `first: 1`).
     * Absent, chain joins stay internal unless exported by the enclosing assembly.
     */
    readonly control?: string;
  }

  /** Join specification between consecutive copies of a chained course. */
  export type IChainJoint =
    | { readonly type: "fixed" }
    | {
        readonly type: "hinge" | "slide";
        readonly range: readonly [number, number] | "endless";
        readonly home?: number;
        readonly drive?: "independent" | "follower" | "passive";
      };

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
