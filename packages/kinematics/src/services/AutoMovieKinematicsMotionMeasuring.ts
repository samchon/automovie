import type {
  AutoMovieCompilerSide,
  AutoMovieStagingUnit,
  IAutoMovieDirections,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
  IAutoMovieStagedCurve,
  IAutoMovieStagedMotion,
  IAutoMovieStagingBound,
  IAutoMovieStagingResult,
} from "@automovie/interface";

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

    /** Upper bound on the greatest observed difference, including measurement uncertainty, in this unit. */
    readonly error: number;
  }

  /**
   * Write a measure over an interval as one curve.
   *
   * The curve has a knot wherever something that the measure reads is not smooth, and more until
   * it lies within the tolerance at the quarter points and every observation used to reach
   * them. A warning reports when the time resolution or the measurement
   * uncertainty leaves an error bound above the tolerance. A turn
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
}
