import type { IAutoMovieMotionClock } from "./IAutoMovieMotionClock";
import type { IAutoMovieMotionEvent } from "./IAutoMovieMotionEvent";
import type { IAutoMovieMotionManner } from "./IAutoMovieMotionManner";

/**
 * The phases of a hand's reach to a contact and back, laid out on one action
 * clock: an optional wait, the approach to the contact, a hold on it, and the
 * release back. A law reads every moving channel's progress from it, so the
 * arm, the fingers and a held prop move on the same instants, and a partner or
 * an interrupt reads the same names.
 *
 * The phases are the clock's own phrase (`IAutoMovieMotionClock`): the
 * approach opens at `strokeStart`, the contact is `stroke` and the release
 * opens at `strokeEnd`, so a reader may name either. A length given as an
 * aimed movement is the time of a movement that stops on a target of that size
 * (Fitts's law, as the arm planner's travel bound reads it), and the
 * performer's manner varies each moving phase without making it shorter than
 * that bound.
 */
export interface IAutoMovieMotionHumanPhases {
  /** The action clock the phases lay out, at the performer's pace. */
  clock: IAutoMovieMotionClock;

  /** The action's duration, seconds. */
  duration: number;

  /**
   * The second an instant falls at.
   *
   * @param instant The instant.
   * @returns Seconds since the action's start.
   */
  at(instant: IAutoMovieMotionHumanPhases.Instant): number;

  /**
   * Minimum-jerk progress between two instants (Flash and Hogan 1985): a
   * point-to-point movement at rest at both ends.
   *
   * @param from The opening instant.
   * @param to The closing instant.
   * @param seconds Seconds since the action's start.
   * @returns 0 until `from`, 1 from `to`.
   */
  share(
    from: IAutoMovieMotionHumanPhases.Instant,
    to: IAutoMovieMotionHumanPhases.Instant,
    seconds: number,
  ): number;

  /**
   * Uniform progress between two instants.
   *
   * @param from The opening instant.
   * @param to The closing instant.
   * @param seconds Seconds since the action's start.
   * @returns 0 until `from`, 1 from `to`, linear between.
   */
  linear(
    from: IAutoMovieMotionHumanPhases.Instant,
    to: IAutoMovieMotionHumanPhases.Instant,
    seconds: number,
  ): number;

  /**
   * The instants as plan events: the clock's phrase instants and, at the same
   * shares, `approach`, `contact` and `release`.
   *
   * @returns The events, as shares of the duration.
   */
  events(): IAutoMovieMotionEvent[];
}

/** The phases' instants, lengths and specification. */
export namespace IAutoMovieMotionHumanPhases {
  /**
   * A phase boundary: the action's `start`, the `approach`'s opening, the
   * `contact`, the `release`'s opening, and the action's `end`, where the
   * release has brought the hand back.
   */
  export type Instant = "start" | "approach" | "contact" | "release" | "end";

  /** A phase's length: seconds, or an aimed movement the body times. */
  export type Length = number | IAimed;

  /** A movement that stops on a target, timed by its distance and size. */
  export interface IAimed {
    /** The variant's tag. */
    type: "aimed";

    /** The distance travelled, metres. */
    reach: number;

    /** The target's width across the grip or the touch, metres; 0 for a point. */
    target: number;
  }

  /** The phases of one reach to a contact and back. */
  export interface ISpec {
    /** A still wait before the approach, seconds; none when absent. */
    wait?: number;

    /** The approach from the start to the contact. */
    approach: Length;

    /** How long the hand holds the contact, seconds; none when absent. */
    hold?: number;

    /** The release from the contact back; the approach's length when absent. */
    release?: Length;

    /** The performer's manner, which varies the moving phases; none when absent. */
    manner?: IAutoMovieMotionManner;
  }
}
