import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { findMeeting } from "../internal/moment-times/findMeeting";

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

    /**
     * Seconds between two readings, such as those of one picture.
     *
     * @exclusiveMinimum 0
     */
    readonly step: number;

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

  /** The meeting, or the nearest that they come when there is none. */
  export interface IMeeting {
    /** The first second at which it is possible, or that at which the least distance is left. */
    readonly second: number;

    /** Where the target is then, metres. */
    readonly at: IAutoMovieVector3;
  }

  /**
   * Find the first second at which the target is within reach of who goes there.
   *
   * The target and what can be covered are read at each step, and a straight line between
   * two readings gives the second. So the author names a moving target and no second, and
   * gets the earliest one. A later target place changes the answer by itself. The answer is
   * sampled, not proved: a meeting that begins and ends between two readings is passed over.
   *
   * For a target that cannot be reached within the interval the answer is the second at which
   * the least distance is left, beside a finding `missed` with that distance. Who goes without
   * any limit covers every distance at once, beside a finding `missing`.
   *
   * It reads no rig. The cost grows with the steps up to the meeting.
   */
  export function find(
    props: IProps,
  ): IAutoMovieStagingResult<IMeeting, IMeeting> {
    return findMeeting(props);
  }
}
