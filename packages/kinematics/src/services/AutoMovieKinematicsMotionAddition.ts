import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieTolerance,
} from "@automovie/interface";

import { addLaws } from "../internal/motion-addition/addLaws";
import { tolerateFactors } from "../internal/motion-addition/tolerateFactors";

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

  /** How exact the factor of an addition has to be. */
  export interface IFactorTolerance {
    /** Number of the addition. */
    readonly addition: number;

    /**
     * The greatest error of its factor that moves nothing by more than the tolerance. It is
     * `Infinity` where the addition moves nothing.
     */
    readonly factor: number;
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

    /**
     * What each addition and each draw adds to each coordinate by itself. With the
     * movement below they sum up to `pieces`.
     */
    readonly parts: readonly IPart[];
  }

  /** What one statement adds to one coordinate. */
  export interface IPart {
    /** Number of the addition or the manner. */
    readonly statement: number;

    /** Number of the body. */
    readonly body: number;

    /** Number of the coordinate in the body's rig. */
    readonly coordinate: number;

    /**
     * The difference that it makes, in the unit of the coordinate, over its own
     * seconds. Outside of them it adds nothing. For a coordinate that trails it holds
     * what other additions brought to the one ahead.
     */
    readonly curve: IAutoMovieStagedCurve;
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
   * What cannot be laid costs itself alone. A target without a movement below is left
   * out of its addition, an addition whose law says nothing is left out of the sum, and
   * where coordinates in the end trail themselves the last addition of the ring gives way.
   * Each is told, and everything else lies as it would without it. The cost grows with the
   * periods that lie in the interval.
   */
  export function add(props: IProps): IAutoMovieStagingResult<IAdded, IAdded> {
    return addLaws(props);
  }

  /**
   * Give, for each addition that follows a measure, how far the factor may be wrong.
   *
   * It is the tolerance of what the addition moves, divided by the greatest movement that it
   * makes at a factor of 1. Whoever measures divides it by the steepest part of the table to
   * know how exactly to measure. The least of all its targets counts. The error of the written
   * curves, which {@link add} keeps within the tolerance, comes on top.
   */
  export function tolerate(
    props: Omit<IProps, "follows">,
  ): readonly IFactorTolerance[] {
    return tolerateFactors(props);
  }
}
