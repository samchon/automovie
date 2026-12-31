import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieStagingVelocity } from "../IAutoMovieStagingVelocity";
import type { IAutoMovieStagingNumber } from "../number/IAutoMovieStagingNumber";
import type { IAutoMovieDirections } from "../term/IAutoMovieDirections";
import type { IAutoMovieFrameReference } from "../term/IAutoMovieFrameReference";
import type { IAutoMovieStagingTolerance } from "../term/IAutoMovieStagingTolerance";
import type { IAutoMovieStagingVector3 } from "../term/IAutoMovieStagingVector3";

/** A frame at a place, with an attitude or a speed. */
export interface IAutoMovieStagingAimFrame {
  /** The variant. */
  readonly type: "frame";

  /** The frame in which the wish is stated. */
  readonly in: IAutoMovieFrameReference;

  /** The frame that shall be there. */
  readonly frame: IAutoMovieFrameReference;

  /** What is wanted in each direction. Absent, all six at 0. */
  readonly hold?: IAutoMovieDirections;

  /**
   * Its speed relative to `in` and in the axes of `in`, in all directions together.
   * Absent, any. A speed along one line alone leaves the joints far more freedom. It
   * is a wish on the measure `rate` of the distance along that line, whose bounds are
   * numbers like any other.
   *
   * On a body that nothing leads behind that moment it is the speed with which the body
   * leaves, after a release or a touch. What strikes it keeps its own way, and a blow
   * that would let it leave otherwise is told as a warning.
   */
  readonly velocity?: IAutoMovieStagingVelocity<IAutoMovieStagingVector3>;

  /**
   * How often it turns on its way there. Two attitudes do not tell it. Absent, it
   * takes the shortest turn.
   */
  readonly turns?: IAutoMovieStagingAimFrame.IDeclaredTurns;

  /** Its own tolerance. An absent member is the staging's. */
  readonly tolerance?: IAutoMovieStagingTolerance;

  /**
   * Greatest error of a wanted speed, metres per second. Required with
   * `velocity.linear`.
   *
   * @exclusiveMinimum 0
   */
  readonly speedTolerance?: IAutoMovieStagingNumber;

  /**
   * Greatest error of a wanted turning speed, degrees per second. Required with
   * `velocity.angular`.
   *
   * @exclusiveMinimum 0
   */
  readonly turnTolerance?: IAutoMovieStagingNumber;
}
export namespace IAutoMovieStagingAimFrame {
  /** A stated count or a supplemental goal for the complete turns between two headings. */
  export interface IDeclaredTurns {
    /** Unit axis of the turns, in the axes of `in`. */
    readonly axis: IAutoMovieVector3;

    /** Whole turns, or the two unwrapped headings that determine them. */
    readonly count: number | IWinding;
  }

  /**
   * A supplemental goal, omitted when the short arc alone reaches the heading.
   *
   * Both angles are read where the goal stands, with its manners and shared names, before the
   * turns are counted. Until then its id is taken, so no other statement in its scope may have
   * it. An omitted goal cannot be named.
   */
  export interface IWinding {
    /** The variant. */
    readonly type: "winding";

    /** Unwrapped starting angle in degrees. */
    readonly from: IAutoMovieStagingNumber;

    /** Unwrapped final angle in degrees. Half turns stay in the short arc. */
    readonly to: IAutoMovieStagingNumber;
  }

  /** Turns that are made before the wanted attitude. */
  export interface ITurns {
    /** Unit axis in the axes of `in` about which it turns. */
    readonly axis: IAutoMovieVector3;

    /**
     * Whole turns beside the part turn that remains, negative for the other way.
     * They count from the last moment at which something held it.
     *
     * @multipleOf 1
     */
    readonly count: number;
  }
}
