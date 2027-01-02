import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { findMeeting } from "../internal/moment-times/findMeeting";

/** Find when something can first reach a target that moves. */
export namespace AutoMovieKinematicsMeetingTime {
  /** What is asked. */
  export interface IProps {
    /** Reads the target at a second. */
    readonly target: IReadTarget;

    /** Both place and recession are constant on (start, end]. The opening may have its own left limit. */
    readonly standing?: boolean;

    /**
     * Certified lower bound on the Euclidean gap over `[from, to]`, or `null` when `[from, to]`
     * cannot be certified. When the lower bound strictly exceeds the maximum possible cover on
     * `[from, to]`, that span is certified clear without stepping through its interior.
     */
    readonly enclose?: (from: number, to: number) => number | null;

    /** Known interior cut or knot seconds to inspect and split certified bounds on. */
    readonly cuts?: Iterable<number>;

    /**
     * When `true`, exhausting an uncertified moving subinterval reports `undecided` instead of
     * `missed` while retaining the nearest sampled fallback in `value`.
     */
    readonly certify?: boolean;

    /**
     * The target carries a keyed offset, which the enclosure does not bound. With `certify`,
     * a miss is reported as `undecided` while the nearest sampled fallback is kept.
     */
    readonly keyed?: boolean;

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

  /** Read the target at a second of the interval, or tell why it cannot be read there. */
  export type IReadTarget = (
    second: number,
  ) => IAutoMovieStagingResult<ITarget>;

  /** The target at one second. */
  export interface ITarget {
    /**
     * Its place, metres, in the frame that is left. For two that go to each other it is the
     * way from the first to the second.
     */
    readonly at: IAutoMovieVector3;

    /**
     * Its speed away from who goes there, metres per second, and 0 where it stands or comes
     * nearer. Who goes arrives with it, as far as the own greatest speed allows.
     *
     * @minimum 0
     */
    readonly recedes: number;
  }

  /** One that goes. */
  export interface IGoer {
    /** The second at which it leaves. */
    readonly leaves: number;

    /** Where it is then, metres. */
    readonly at: IAutoMovieVector3;

    /** Speed along its way when it leaves, metres per second. */
    readonly start: number;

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
   * For a standing target the monotone distance law is inverted between departures
   * and readiness events. Otherwise the target and cover are read at each step, and a straight line between
   * two readings gives the second. So the author names a moving target and no second, and
   * gets the earliest one. A later target place changes the answer by itself. Without `enclose`
   * the answer is sampled, not proved: a meeting that begins and ends between two readings is
   * passed over. With it, a span that the bound does not exclude is halved, earlier half first,
   * until two seconds are one or the halving readings are used up.
   *
   * For a target that cannot be reached within the interval the answer is the second at which
   * the least distance is left, beside a finding `missed` with that distance. Who goes without
   * any limit covers every distance at once, beside a finding `missing`.
   *
   * It reads no rig, and the target only through its reader, so a place that a sweep, a curve
   * or a distance between surfaces gives is met alike. A standing target takes at most two
   * readings. Otherwise the cost is one reading for each step
   * up to the meeting. A step that cannot advance the current time returns a range finding
   * with the nearest sample so far. Where the reader fails its findings are told.
   */
  export function find(
    props: IProps,
  ): IAutoMovieStagingResult<IMeeting, IMeeting | null> {
    return findMeeting(props);
  }
}
