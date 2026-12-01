import type { IAutoMovieMotionManner } from "./IAutoMovieMotionManner";
import type { IAutoMovieMotionHumanVariation } from "./IAutoMovieMotionHumanVariation";
import type { IAutoMovieMotionPhases } from "./IAutoMovieMotionPhases";

/**
 * The phases of a person's action laid out on one action clock, at the
 * performer's manner (`AutoMovieMotionHumanPhases`).
 *
 * The phases of one reach (`AutoMovieMotionHumanPhases.of`) are an optional
 * wait, the approach to the contact, a hold on it and the release back. They
 * are the clock's own phrase (`IAutoMovieMotionClock`): the approach opens at
 * `strokeStart`, the contact is `stroke` and the release opens at
 * `strokeEnd`, so a reader may name either. Named phases in order
 * (`AutoMovieMotionHumanPhases.sequence`) take their own names as instants,
 * between `start` and `end`. Either may add names of its own for an instant
 * (`names`), which events, readers and cut rows accept beside the instant's.
 *
 * A length given as an aimed movement is the performer's time for a movement
 * that stops on a target of that size, and a transport the performer's time
 * for a movement in free space, both by Fitts's law at the performer's skill
 * (`AutoMovieMotionHumanVariation.accuracy` and `transport`). The manner then
 * scales every moving phase, a timed one included, by its tempo and a `still`
 * phase (a hold) by its hold factor; a cycle span, a pinned phase and a
 * `fixed` one keep their seconds.
 *
 * @template Instant The instants the phases name.
 */
export interface IAutoMovieMotionHumanPhases<
  Instant extends string = IAutoMovieMotionHumanPhases.Instant,
> extends IAutoMovieMotionPhases<Instant> {
  /**
   * The skill ranges the phases' lengths read (an aimed or transported
   * movement's time, a declared range), which `AutoMovieMotionHumanAuthoring.act`
   * adds to the plan's `variations`; none when absent.
   */
  uses?: readonly IAutoMovieMotionHumanVariation.IUse[];
}

/** The phases' instants, lengths and specifications. */
export namespace IAutoMovieMotionHumanPhases {
  /**
   * A boundary of one reach's phases: the action's `start`, the `approach`'s
   * opening, the `contact`, the `release`'s opening, and the action's `end`,
   * where the release has brought the hand back.
   */
  export type Instant = "start" | "approach" | "contact" | "release" | "end";

  /**
   * A phase's length: seconds, a movement the body times (aimed or in free
   * space, at the performer's skill), a declared skill range, a span of an
   * entity's published cycle, or the second it ends at.
   */
  export type Length =
    | IAutoMovieMotionPhases.Length
    | IAimed
    | ITransport
    | IRanged
    | IScaled;

  /**
   * A phase whose length scales with the performer's size by dynamic
   * similarity: `seconds × sqrt(measure / reference)`, so a larger body moves
   * slower in the same proportion (Froude scaling, Alexander 1984).
   *
   * @todo Not implemented: phases given a scaled length throw until its body
   *   lands.
   */
  export interface IScaled {
    /** The variant's tag. */
    type: "scaled";

    /** The length at the reference size, seconds, 0 or more. */
    seconds: number;

    /** The body measure that scales it. */
    by: "hipHeight" | "legLength" | "stature";

    /** The measure's reference value, metres, positive. */
    reference: number;
  }

  /**
   * A phase whose length is a declared skill range in seconds, read at the
   * performer's skill with their style and the instance's scatter
   * (`AutoMovieMotionHumanVariation.quantity`).
   */
  export interface IRanged {
    /** The variant's tag. */
    type: "range";

    /** The range, in seconds (`unit: "s"`). */
    range: IAutoMovieMotionHumanVariation.IRange;
  }

  /** A movement that stops on a target, timed by its distance and size. */
  export interface IAimed {
    /** The variant's tag. */
    type: "aimed";

    /** The distance travelled, metres. */
    reach: number;

    /** The target's width across the grip or the touch, metres; 0 for a point. */
    target: number;
  }

  /**
   * A movement in free space with no target to stop on (a swing out of the
   * way, a return to the side), timed by its distance.
   */
  export interface ITransport {
    /** The variant's tag. */
    type: "transport";

    /** The distance travelled, metres. */
    reach: number;
  }

  /**
   * The phases of one reach to a contact and back.
   *
   * @template Alias The names the phases add for their instants.
   */
  export interface ISpec<Alias extends string = never> {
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

    /**
     * Names of the action's own for instants (`{ contact: "offered" }`), each
     * an event at its instant and accepted wherever the instant is; none when
     * absent.
     */
    names?: Readonly<Partial<Record<Instant, Alias>>>;
  }

  /**
   * Named phases laid end to end, at the performer's manner.
   *
   * @template Name The phases' names.
   * @template Alias The names the phases add for their instants.
   */
  export interface ISequence<Name extends string = string, Alias extends string = never>
    extends IAutoMovieMotionPhases.ISequence<Name, IPhase<Name>> {
    /** The performer's manner, which varies the moving phases; none when absent. */
    manner?: IAutoMovieMotionManner;

    /**
     * Names of the action's own for instants, each an event at its instant
     * and accepted wherever the instant is; none when absent.
     */
    names?: Readonly<Partial<Record<Name | "start" | "end", Alias>>>;
  }

  /**
   * Progress through a span of a scalar other than time, such as a
   * handspring's arch as its hands pass from vertical to the floor's angle.
   */
  export interface IProgress {
    /** The scalar's value now. */
    value: number;

    /** The value at which progress is 0; below `to` or above it. */
    from: number;

    /** The value at which progress is 1; not equal to `from`. */
    to: number;

    /**
     * The profile across the span: minimum-jerk (at rest at both ends) or
     * linear; minimum-jerk when absent.
     */
    shape?: "minimum-jerk" | "linear";
  }

  /**
   * One named phase of a person's sequence.
   *
   * @template Name The phase's name.
   */
  export interface IPhase<Name extends string = string>
    extends IAutoMovieMotionPhases.IPhase<Name, Length> {
    /**
     * Whether the phase is still (a wait or a hold), which keeps its length
     * under the manner's variation; moving when absent.
     */
    still?: boolean;

    /**
     * Whether the phase keeps its authored length with no manner draw while
     * it moves (an author-timed or partner-matched phase, as a carried
     * person's lift); varied by the manner when absent. A cycle span is always
     * fixed.
     */
    fixed?: boolean;
  }
}
