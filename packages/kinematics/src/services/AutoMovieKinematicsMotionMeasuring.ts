import type {
  AutoMovieCompilerSide,
  AutoMovieStagingUnit,
  IAutoMovieDirections,
  IAutoMovieMeasured,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
  IAutoMovieStagedCurve,
  IAutoMovieStagedMotion,
  IAutoMovieStagingBound,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { measureMotion } from "../internal/motion-measuring/measureMotion";
import { traceMotion } from "../internal/motion-measuring/traceMotion";
import type { AutoMovieKinematicsFrameReading } from "./AutoMovieKinematicsFrameReading";

/** Read one measure from a motion. */
export namespace AutoMovieKinematicsMotionMeasuring {
  /** What is asked. */
  export interface IProps {
    /** The staging that was read. */
    readonly staging: IAutoMovieResolvedStaging;

    /** The seconds of its moments. */
    readonly schedule: IAutoMovieResolvedSchedule;

    /** The motion. */
    readonly motion: IAutoMovieStagedMotion;

    /**
     * Frames that belong to another movement than this one. A frame with the rule `base` is
     * found here by what it says. One that is missing leaves what reads it unknown. Absent,
     * no such frame is known.
     */
    readonly tracks?: readonly AutoMovieKinematicsFrameReading.ITrack[];

    /**
     * The statement whose measure is read: its number in the staging, or one that
     * was resolved against it afterwards.
     */
    readonly statement: number | IAutoMovieResolvedStatement;

    /**
     * Which measure of it, counted from 0 in the order in which the declaration
     * lists them, inner ones where they stand. A relation and a goal of place name
     * one of their directions instead.
     */
    readonly measure: number | keyof IAutoMovieDirections;

    /** Seconds. Equal ends read one instant. */
    readonly interval: IAutoMovieMotionInterval;

    /** From which side one instant is read. It says nothing for an interval. */
    readonly side: AutoMovieCompilerSide;

    /**
     * Bounds of which only is asked whether the measure keeps them. The second at which the
     * answer changes is then found. `null` asks for the values.
     */
    readonly question: IQuestion | null;

    /**
     * Width between the least and the greatest value, in the unit of the measure, at
     * which a span of a proven range is fine enough.
     *
     * @exclusiveMinimum 0
     */
    readonly resolution: number;
  }

  /** Bounds that a caller wants to know kept. */
  export interface IQuestion {
    /** The bounds. */
    readonly within: IAutoMovieStagingBound;

    /**
     * How far beyond them still counts.
     *
     * @minimum 0
     */
    readonly tolerance: number;
  }

  /** What is asked for a curve. */
  export interface ITraceProps extends Pick<
    IProps,
    "staging" | "schedule" | "motion" | "tracks" | "statement" | "measure"
  > {
    /** Seconds over which it is written. They have to last. */
    readonly interval: IAutoMovieMotionInterval;

    /**
     * How far the curve may lie from the measure, in its unit.
     *
     * @exclusiveMinimum 0
     */
    readonly tolerance: number;
  }

  /** A measure over time. */
  export interface ITraced {
    /** Its unit. */
    readonly unit: AutoMovieStagingUnit;

    /** Its value over the interval. */
    readonly values: IAutoMovieStagedCurve;

    /** Greatest difference between both that was found, in this unit. */
    readonly error: number;
  }

  /**
   * Write a measure over an interval as one curve.
   *
   * The curve has a knot wherever something that the measure reads is not smooth, and more until
   * it lies within the tolerance at the quarter points and every observation used to reach
   * them. A warning reports excess error at the time limit. A turn
   * goes on beyond half a turn. Where the measure jumps, as a load does at a new contact, the
   * curve jumps at that knot.
   *
   * While the measure has no value the curve keeps the nearest known one, and a warning names
   * what is missing. Only a measure that has no value at any second of the interval, or that
   * the statement does not have, gives no curve.
   */
  export function trace(
    props: ITraceProps,
  ): IAutoMovieStagingResult<ITraced, ITraced | null> {
    return traceMotion(props);
  }

  /**
   * Tell the values of a measure over every part of an interval.
   *
   * A coordinate, its rates and a comfort are polynomials between two knots, so the two numbers of
   * such a span hold at every instant of it, and the span says so. Every other measure is read at the
   * knots, between knots and at the drawn frames. A bend in the readings can require more
   * samples until the requested resolution or time limit is reached. Such a range reports
   * observations only. It cannot rule out an excursion between them.
   *
   * One definition serves goals, conditions, events and reports. A measure that
   * the rigs, the masses or a missing service leave open is `unknown` with what is
   * missing, and never 0. A rate is that of the inner measure: at an impact it is
   * read from the side that was asked.
   *
   * An interval that leaves the motion is read where the motion is, with an error of the
   * kind `range`. A bound that cannot be read leaves the values without its question.
   * Only a measure that the statement does not have, or a rate that no measure has, gives
   * no value. A caller tells that as untested and goes on, since the motion stays as it is.
   *
   * It changes nothing and reads no picture. The cost grows with the pieces of the
   * curves that move the measure and with the length of the interval.
   */
  export function measure(
    props: IProps,
  ): IAutoMovieStagingResult<IAutoMovieMeasured, IAutoMovieMeasured | null> {
    return measureMotion(props);
  }
}
