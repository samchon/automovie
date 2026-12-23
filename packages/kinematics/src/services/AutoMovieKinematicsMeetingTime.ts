import { AutoMovieGeometryRefusalOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Find when something can first reach a target that moves. */
export namespace AutoMovieKinematicsMeetingTime {
  /** What is asked. */
  export interface IProps {
    /**
     * Place of the target over the seconds, metres, in the frame that is left. For
     * two that go to each other it is the way from the first to the second.
     */
    readonly target: IAutoMovieStagedCurve;

    /**
     * Who goes. One goes to the target, or two go to each other.
     *
     * @minItems 1
     * @maxItems 2
     */
    readonly goers: readonly IGoer[];

    /** No meeting outside these seconds counts. */
    readonly interval: IAutoMovieMotionInterval;

    /** Seconds within which two times are one. */
    readonly tolerance: number;
  }

  /** One that goes. */
  export interface IGoer {
    /** The second at which it leaves. */
    readonly leaves: number;

    /** Where it is then, metres. */
    readonly at: IAutoMovieVector3;

    /** Speed along its way when it leaves, metres per second. */
    readonly start: number;

    /** Speed along its way when it arrives, metres per second. */
    readonly end: number;

    /** Greatest speed, metres per second, or `null` for none that is stated. */
    readonly speed: number | null;

    /** Greatest gain of speed, metres per second squared, or `null`. */
    readonly acceleration: number | null;

    /** Greatest loss of speed, metres per second squared, or `null`. */
    readonly braking: number | null;

    /**
     * Length of its way divided by the straight distance.
     *
     * @minimum 1
     */
    readonly detour: number;

    /**
     * How long it wants to take, or `null` for the least time. It is `seconds` times
     * `(distance now / distance)^power`, and never less than the limits allow.
     */
    readonly wants: IWanted | null;
  }

  /** A measured time for a measured distance. */
  export interface IWanted {
    /** Metres in the measured case. */
    readonly distance: number;

    /** Seconds in the measured case. */
    readonly seconds: number;

    /** How the time grows with the distance. */
    readonly power: number;
  }

  /** The meeting. */
  export interface IMeeting {
    /** The first second at which it is possible. */
    readonly second: number;

    /** Where the target is then, metres. */
    readonly at: IAutoMovieVector3;
  }

  /**
   * Find the first second at which the target is within reach of who goes there.
   *
   * No earlier second in the interval is possible under the limits and with the time
   * that each wants to take, whatever the target does between two readings, because its own speed bounds each step. So
   * the author names a moving target and no second, and gets the earliest one. A
   * later target place changes the answer by itself.
   *
   * A target that cannot be reached within the interval is refused as `missed`
   * with the least distance that is left. A speed without any limit is refused as
   * `missing`, because every second would do.
   *
   * It reads no rig. The cost grows with the pieces of the target's curve.
   */
  export function find(props: IProps): IAutoMovieStagingResult<IMeeting> {
    // @todo Step forward by what the target's speed allows until the least time of
    // the way fits, then close in on that second. A contact with a body that moves
    // needs its time before its pose.
    return AutoMovieGeometryRefusalOperations.unwritten("AutoMovieKinematicsMeetingTime.find", props);
  }
}
