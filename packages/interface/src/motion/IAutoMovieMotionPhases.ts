import type { IAutoMovieMotionClock } from "./IAutoMovieMotionClock";
import type { IAutoMovieMotionEvent } from "./IAutoMovieMotionEvent";
import type { IAutoMovieMotionInfluence } from "./IAutoMovieMotionInfluence";

/**
 * The phases of any entity's action laid out on one action clock. Every
 * moving channel reads its progress from it, so the parts of one entity, a
 * held or driven prop and a partner move on the same named instants, and an
 * interrupt reads the same names.
 *
 * Instants are named, never written as shares: `start` at 0, `end` at the
 * duration, and the phases' own names between.
 *
 * @template Instant The instants the phases name.
 */
export interface IAutoMovieMotionPhases<Instant extends string = string> {
  /** The action clock the phases lay out. */
  clock: IAutoMovieMotionClock;

  /** The action's duration, seconds. */
  duration: number;

  /**
   * The second an instant falls at.
   *
   * @param instant The instant.
   * @returns Seconds since the action's start.
   */
  at(instant: Instant): number;

  /**
   * Minimum-jerk progress between two instants (Flash and Hogan 1985): a
   * point-to-point movement at rest at both ends.
   *
   * @param from The opening instant.
   * @param to The closing instant.
   * @param seconds Seconds since the action's start.
   * @returns 0 until `from`, 1 from `to`.
   */
  share(from: Instant, to: Instant, seconds: number): number;

  /**
   * Uniform progress between two instants.
   *
   * @param from The opening instant.
   * @param to The closing instant.
   * @param seconds Seconds since the action's start.
   * @returns 0 until `from`, 1 from `to`, linear between.
   */
  linear(from: Instant, to: Instant, seconds: number): number;

  /**
   * The instants as plan events, each at its share of the duration; `start`,
   * `end` and any instant marked silent are left out.
   *
   * @returns The events, in time order.
   */
  events(): IAutoMovieMotionEvent[];

  /**
   * An influence over two instants, with minimum-jerk ramps.
   *
   * @param props The opening and closing instants, the ramps and the peak.
   * @returns The influence.
   * @throws When the window closes at or before it opens, a ramp is
   *   negative, the ramps exceed the window, or the peak leaves [0, 1].
   */
  influence(
    props: IAutoMovieMotionPhases.IInfluence<Instant>,
  ): IAutoMovieMotionInfluence;

  /**
   * A scalar keyed at instants, such as a joint angle that drives a shape (a
   * handspring's arch, a bow's depth): the first key's value until its
   * instant and the last key's from its instant, at rest at both. Between
   * them it is a quintic via-point spline (Flash and Hogan 1985's
   * minimum-jerk between rests): it passes through an interior key at a rate
   * matched on both sides, at rest where the key is a turning point, ties a
   * neighbour or is marked `through: false`, so it never overshoots its keys.
   * Two equal keys hold the value between them; two keys at one instant step
   * from the first value to the second there.
   *
   * @param props The keys, in time order.
   * @returns The scalar at a second since the action's start.
   * @throws When there is no key, or a key falls before the one listed
   *   before it.
   */
  shape(props: IAutoMovieMotionPhases.IShape<Instant>): (seconds: number) => number;
}

/** The phases' lengths and specifications. */
export namespace IAutoMovieMotionPhases {
  /**
   * A phase's length: seconds, a span of an entity's published cycle, or the
   * second the phase ends at.
   */
  export type Length = number | ICycleSpan | IAt;

  /**
   * A phase pinned to end at an action second, such as a catch's contact at an
   * intercept's second or a beat matched to a partner's. The manner never
   * varies it, so the phases before it absorb their manner and it still ends
   * there.
   */
  export interface IAt {
    /** The variant's tag. */
    type: "at";

    /**
     * The second the phase ends at, since the action's start; at or after the
     * second it opens.
     */
    seconds: number;
  }

  /**
   * A span of an entity's published cycle (`IAutoMovieMotionCycle`), in
   * cycle shares: the phase lasts from its opening until the cycle, having
   * reached `from` at or after that opening, reaches `to`. Spans laid end to
   * end on shares that meet (0 to 0.5, then 0.5 to 1) stay locked to the
   * cycle, so an action phase-locks to a horse's stride, a crank's turn or an
   * oar's stroke (posting trot, pedalling, rowing). The manner never varies a
   * cycle span.
   */
  export interface ICycleSpan {
    /** The variant's tag. */
    type: "cycle";

    /** The entity that publishes the cycle. */
    entity: string;

    /** The cycle's name on that entity. */
    cycle: string;

    /** The cycle share the phase opens at, in [0, 1). */
    from: number;

    /**
     * The cycle share the phase closes at, above `from`; above 1 runs into
     * later cycles (1.25 closes a quarter into the next).
     */
    to: number;
  }

  /**
   * Named phases laid end to end, for an action whose shape is not a single
   * movement (a climb's rungs, a throw's wind-up, stride and release).
   *
   * @template Name The phases' names.
   * @template Phase The phase record.
   */
  export interface ISequence<
    Name extends string = string,
    Phase extends IPhase<Name, unknown> = IPhase<Name>,
  > {
    /** The phases in order; each name opens its phase. */
    phases: readonly Phase[];
  }

  /**
   * One named phase of a sequence.
   *
   * @template Name The phase's name.
   * @template Span The phase's length.
   */
  export interface IPhase<Name extends string = string, Span = Length> {
    /**
     * The instant that opens the phase; unique in the sequence, and neither
     * `start` nor `end`.
     */
    name: Name;

    /** The phase's length. */
    length: Span;

    /**
     * Whether the phase's name is an event of the plan; true when absent.
     * False keeps the name usable as an instant but out of `events()`, as a
     * first phase that would repeat `start` at 0.
     */
    event?: boolean;
  }

  /**
   * A scalar keyed at instants of the phases.
   *
   * @template Instant The instants the phases name.
   */
  export interface IShape<Instant extends string = string> {
    /** The keys in time order; at least one. */
    keys: readonly IKey<Instant>[];
  }

  /**
   * One key of a shape: a value at an instant.
   *
   * @template Instant The instants the phases name.
   */
  export interface IKey<Instant extends string = string> {
    /** The instant the value is reached at. */
    at: Instant;

    /** The value, in the scalar's own unit (degrees for an angle). */
    value: number;

    /**
     * Whether the scalar passes through an interior key without stopping;
     * true when absent. The first and last keys always rest.
     */
    through?: boolean;
  }

  /**
   * An influence window over two instants of the phases.
   *
   * @template Instant The instants the phases name.
   */
  export interface IInfluence<Instant extends string = string> {
    /** The instant at which the weight leaves 0. */
    from: Instant;

    /** The instant at which the weight is back at 0. */
    to: Instant;

    /** Seconds the weight takes to reach the peak; 0.1 of the window when absent. */
    rise?: number;

    /** Seconds the weight takes to fall from the peak; 0.1 of the window when absent. */
    fall?: number;

    /** The weight held between the ramps, in [0, 1]; 1 when absent. */
    peak?: number;
  }
}
