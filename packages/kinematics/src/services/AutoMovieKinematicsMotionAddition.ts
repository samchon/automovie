import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedReads,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieTolerance,
} from "@automovie/interface";

import type { RateBound } from "../internal/mass-movement/RateBound";
import { raiseFrames } from "../internal/motion-addition/raiseFrames";
import { tolerateFactors } from "../internal/motion-addition/tolerateFactors";
import type { AutoMovieKinematicsStatementMeasuring } from "./AutoMovieKinematicsStatementMeasuring";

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

    /**
     * What each statement of `staging` reads. A drawn manner takes its wishes from it. Absent, it
     * is found here for each of them.
     */
    readonly reads?: IAutoMovieResolvedReads;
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

    /**
     * Second just before which the speed of the frame still counts. Then both curves are those
     * of a speed of 1 metre and 1 degree per second in each axis, and the caller multiplies each
     * axis by the speed of the frame there, as seen from the frame that states the axes. Absent,
     * the curves are whole.
     */
    readonly moving?: number;
  }

  /**
   * Give, for each addition that follows a measure, how far the factor may be wrong.
   *
   * It is the tolerance of what the addition moves, divided by the greatest movement that it
   * makes at a factor of 1. Whoever measures divides it by the steepest part of the table to
   * know how exactly to measure. The least of all its targets counts. The error of the written
   * curves, which adding the laws keeps within the tolerance, comes on top.
   */
  export function tolerate(
    props: Omit<IProps, "follows">,
  ): readonly IFactorTolerance[] {
    return tolerateFactors(props);
  }

  /** Frames that additions move over a finished movement. */
  export interface IRaising {
    /** The staging that was read. */
    readonly staging: IAutoMovieResolvedStaging;

    /** The second of each moment. */
    readonly seconds: Float64Array;

    /** The finished movement, with nothing of an addition on a frame in it. */
    readonly pieces: readonly IAutoMovieResolvedPieces[];

    /** The frames, those that share a body together. No two of them have a body in common. */
    readonly parts: readonly IRaisedPart[];

    /** What stands against the additions. */
    readonly held: readonly IHeldLink[];
  }

  /** Frames that are led to their places together. */
  export interface IRaisedPart {
    /** From the first begin to the last end of the additions. */
    readonly interval: IAutoMovieMotionInterval;

    /**
     * The roots and coordinates that may move for them, and the statements that have to go on
     * holding, such as the relation by which a body is carried.
     */
    readonly part: IAutoMovieResolvedPart;

    /** Weight of each freedom's departure from the movement, in the order of the unknowns. */
    readonly costs: Float64Array;

    /**
     * Seconds at which the pose is solved, where the additions bend. Both ends of the interval
     * are added.
     */
    readonly keys: readonly number[];

    /**
     * Seconds between them at which the joined poses are only looked at, such as moments of the
     * staging. One is solved too where they miss what is asked there, or where the movement below
     * bends. The middle between each two seconds is always looked at. Absent, there is no other one.
     */
    readonly looks?: readonly number[];

    /**
     * Seconds at which the finished differences are compared with `moved` itself, such as the one that a
     * caller asks for. One is solved where they miss its share of the tolerance, unless a solved second lies
     * nearer than the tolerance of time. Those outside of the interval are not read. Absent, there is none.
     */
    readonly instants?: readonly number[];

    /** Seconds over which the quickest of the additions grows. One that is there at once has 0. */
    readonly ramp: number;

    /** Where the additions want their frames at a second. */
    readonly moved: (
      second: number,
      side: AutoMovieCompilerSide,
    ) => readonly AutoMovieKinematicsStatementMeasuring.IMoved[];

    /**
     * How fast `moved` changes. With it the raised movement is bounded between the seconds that were
     * looked at, and what stays open is told. Where its rates are `null` the original targets are read
     * inside each candidate span and the unbounded interval is reported. Absent, nothing is proved or told of it.
     */
    readonly bounds?: IRaisedBounds;
  }

  /** Bounds of where additions want their frames. */
  export interface IRaisedBounds {
    /** Seconds at which the rates of `moved` jump or another frame is asked for, in any order. */
    readonly knots: readonly number[];

    /**
     * Bounds of the places and turns over a part without such a second, in the order of the entries of `moved` at
     * the right side of its begin.
     */
    readonly rates: (start: number, end: number) => readonly RateBound[];
  }

  /** A link that a contact, a goal or a path holds. */
  export interface IHeldLink {
    /** Number of the body. */
    readonly body: number;

    /** Number of the link. */
    readonly link: number;

    /** When it is held. */
    readonly interval: IAutoMovieMotionInterval;
  }

  /**
   * Lead frames to where additions want them, over a movement that is finished.
   *
   * The pose is solved once at each key, from the movement there, and the differences are joined
   * by cubics. Between two solved seconds the joined movement is looked at in the middle, and at both
   * quarters where that serves. Where it misses a held link or an addition by more than a tenth of the
   * tolerance, that second is solved too and what lies beside it is looked at in the same way, down
   * to the tolerance of time.
   *
   * An addition ranks behind every wish, so a held link stays where the movement has it, with the
   * same velocity. The limb that ends in it gives way as far as it can, and what this leaves of
   * the addition is played. Before and behind such a time the difference goes over between what
   * the link allows and what is wanted as fast as the additions grow or change by themselves, and
   * the keys in it are left out. So nothing jumps where a foot is set down.
   *
   * What falls short of an addition is told at it as a warning, with the seconds and the size.
   * A second at which a body has no place is told and left out. With `bounds`, time in which nothing bounds
   * the movement is told as an `undecided` warning. Without them the answer holds at the seconds that were
   * looked at and at `instants`, and says nothing of the time between.
   *
   * With `bounds` the joined movement is also bounded between all of these seconds, from the rates of the
   * links that move each frame and each held link. A piece that this leaves open is halved a few times
   * without a solve, and a second in it is solved where it misses more than a tenth of the tolerance. Then no led frame
   * and no held link leaves its place by more than the tolerance at any second, but for what is told: the
   * seconds in which the bodies follow an addition only in part, and those in which the bound stays open.
   *
   * @returns The differences, one or more for each body, to be laid over the movement.
   */
  export function raise(
    props: IRaising,
  ): IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[], readonly IAutoMovieResolvedPieces[]> {
    return raiseFrames(props);
  }
}
