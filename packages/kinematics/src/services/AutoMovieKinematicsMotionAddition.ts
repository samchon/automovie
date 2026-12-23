import { AutoMovieGeometryRefusalOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieTolerance,
} from "@automovie/interface";

/** Lay the additions over a movement. */
export namespace AutoMovieKinematicsMotionAddition {
  /** What is asked. */
  export interface IProps {
    /** The staging that was read. */
    readonly staging: IAutoMovieResolvedStaging;

    /** The seconds of all moments. */
    readonly schedule: IAutoMovieResolvedSchedule;

    /** The movement below them. */
    readonly pieces: readonly IAutoMovieResolvedPieces[];

    /**
     * Numbers of the additions that are laid over it, and of the manners whose
     * `shift.free` is drawn.
     */
    readonly additions: Int32Array;

    /**
     * The measures that an addition follows, read from `pieces`, by number of
     * the addition. An addition without an entry follows none.
     */
    readonly follows: readonly IFollowed[];

    /** Greatest error of the curves. */
    readonly tolerance: IAutoMovieTolerance;
  }

  /** A measure over time. */
  export interface IFollowed {
    /** Number of the addition. */
    readonly addition: number;

    /** The measured value over the staging's seconds. */
    readonly values: IAutoMovieStagedCurve;
  }

  /** The movement with its additions. */
  export interface IAdded {
    /** The curves of every body that an addition changes, over the whole time. */
    readonly pieces: readonly IAutoMovieResolvedPieces[];

    /**
     * Frames that additions move in space. The coordinates that follow them are
     * found by the solve, so they are handed on over time. At a solved second the
     * caller adds them to the place that the frame has in the pose without them, which
     * is `AutoMovieKinematicsStatementMeasuring.IMoved`.
     */
    readonly frames: readonly IFrame[];
  }

  /** A frame with what is added to it. */
  export interface IFrame {
    /** Number of the addition. */
    readonly addition: number;

    /** Number of the target in its list. */
    readonly target: number;

    /** Shift in the axes that the target states, metres. */
    readonly move: IAutoMovieStagedCurve;

    /** Turn about these axes as a rotation vector, degrees. */
    readonly turn: IAutoMovieStagedCurve;
  }

  /**
   * Add every law to the coordinates and frames that it names.
   *
   * Additions sum up, so their order does not matter and none switches another
   * one off. Each grows and fades over its ramp with a continuous rate. A law is
   * a function of time alone: noise at a second is the same whatever else is
   * read, and a wave whose period changes keeps its phase. A coordinate that
   * trails another one reads that one's sum at the earlier second.
   *
   * The spread of a manner is drawn here too, one number for each coordinate at each
   * wish and a smooth way between them. It lies in the movement to which a solve stays
   * near, so the solve takes out what would move a contact or a wish and keeps the rest.
   *
   * Nothing is brought back into a range or onto a contact here. What an addition
   * breaks is found by the check that follows and corrected as anything else is,
   * and the report compares both to tell how much of it was taken away.
   *
   * A trailing coordinate that in the end trails itself is refused. The cost
   * grows with the periods that lie in the interval.
   */
  export function add(props: IProps): IAutoMovieStagingResult<IAdded> {
    // @todo Write each law as cubic pieces within the tolerance, scale it by its
    // size, its ramp and what it follows, and sum it up. Breath, sway and
    // overshoot are all additions, whatever body they lie on.
    return AutoMovieGeometryRefusalOperations.unwritten("AutoMovieKinematicsMotionAddition.add", props);
  }
}
