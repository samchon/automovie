import { AutoMovieGeometryRefusalOperations } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieDirections,
  IAutoMovieMeasured,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
  IAutoMovieStagedMotion,
  IAutoMovieStagingBound,
  IAutoMovieStagingResult,
} from "@automovie/interface";

/** Read one measure from a motion, with what lies between two looks. */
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
     * Bounds of which only is asked whether the measure keeps them. The work stops
     * where that is known. `null` asks for the range of the values.
     */
    readonly question: IQuestion | null;

    /**
     * Width between the least and the greatest value, in the unit of the measure, at
     * which a span is fine enough.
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

  /**
   * Bound a measure over every part of an interval.
   *
   * The two numbers of a span hold at every instant of it where a bound of the
   * motion exists, and the span says so. Where none exists they are those of the
   * instants that were read, and the span says that. So a value that is exceeded
   * for a hundredth of a second between two pictures is not missed in silence.
   *
   * One definition serves goals, conditions, events and reports. A measure that
   * the rigs, the masses or a missing service leave open is `unknown` with what is
   * missing, and never 0. A rate is that of the inner measure: at an impact it is
   * read from the side that was asked.
   *
   * It changes nothing and reads no picture. The cost grows with the pieces of the
   * curves that move the measure and with the logarithm of the resolution.
   */
  export function measure(props: IProps): IAutoMovieStagingResult<IAutoMovieMeasured> {
    // @todo Write each measure as a function of the pose with a bound of its change
    // over a span, and halve until the question or the resolution is met. Judges,
    // events, the check of a base and the report all read it.
    return AutoMovieGeometryRefusalOperations.unwritten("AutoMovieKinematicsMotionMeasuring.measure", props);
  }
}
