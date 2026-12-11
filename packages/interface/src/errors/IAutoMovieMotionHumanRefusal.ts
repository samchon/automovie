import type { IAutoMovieErrorFeasible } from "./IAutoMovieErrorFeasible";

/**
 * A composition the vocabulary refuses to perform, as a value its author can
 * act on: who was to act, which action, which axis of it is at fault, the value
 * given, what would have been accepted, and what to change.
 *
 * The author of a composition is a coding agent that never sees the film it
 * asks for until it is built, so a refusal is its only feedback. Each refusal
 * therefore names one axis and one repair, and the same facts are fields, so a
 * program reads them without parsing the message:
 *
 * ```ts
 * const prepared = AutoMovieMotionHumanPerformance.prepare(input);
 * if (!prepared.success)
 *   for (const error of prepared.errors)
 *     console.log(error.axis, error.feasible, error.fix);
 * ```
 *
 * A refusal is deterministic: it depends on the composition, the bodies and the
 * places, never on the seed. Repair it at the axis it names (move the target,
 * change the value, release the hand, declare the cut); catching it and
 * carrying on performs nothing.
 *
 * A law that refuses knows the axis but not always its place in the film, so it
 * may raise a refusal with no performer; the performance locates it
 * ({@link AutoMovieMotionHumanRefusal.locate}) before it reaches the author.
 */
export interface IAutoMovieMotionHumanRefusal extends Error {
  /** The authoring data cannot provide the referenced subject or pose. */
  readonly structural?: boolean;

  /** The class of refusal. */
  readonly kind: IAutoMovieMotionHumanRefusal.Kind;

  /**
   * The performer who was to act; empty until the performance locates the
   * refusal.
   */
  readonly performer: string;

  /** The action refused; empty until located, unless the law named it. */
  readonly act: string;

  /**
   * Which occurrence of that action in the performer's chain, from 1; 0 until
   * located.
   */
  readonly instance: number;

  /** The arm group whose solve was refused, when the law identifies one. */
  readonly group?: number | undefined;

  /** The axis at fault: a parameter's name, or `cut`, `channel`, `base`. */
  readonly axis: string;

  /** The value given on that axis, as the author wrote it or as it was measured. */
  readonly value: unknown;

  /**
   * What the axis accepts here: a range, the alternatives, or null when neither
   * applies.
   */
  readonly feasible: IAutoMovieMotionHumanRefusal.IFeasible | null;

  /** Why it is refused, with the measured numbers. */
  readonly reason: string;

  /** One sentence naming what to change. */
  readonly fix: string;

  /**
   * This refusal with its place in the film, keeping any place it already
   * names: a law that named its own performer or action is not overwritten.
   *
   * @param where The performer, the action and the occurrence.
   * @returns The located refusal; this one when it is located already.
   */
  locate(
    where: IAutoMovieMotionHumanRefusal.IWhere,
  ): IAutoMovieMotionHumanRefusal;
}

/** Companion types of {@link AutoMovieMotionHumanRefusal}. */
export namespace IAutoMovieMotionHumanRefusal {
  /**
   * The classes of refusal, each repaired at a different place:
   *
   * - `parameter`: a value outside what the action accepts; change the value.
   * - `reach`: a target, site or support the body cannot reach from where it is;
   *   move the target, come nearer, or let the body lean or step.
   * - `affordance`: a prop, a point or a grip that is missing or already held;
   *   name one that exists or release the hand.
   * - `channel`: two movements claim one body part at one time; give one of them
   *   another part or another time.
   * - `cut`: an action is cut where its law declares no window; cut inside a
   *   declared window.
   * - `participant`: a performer, a partner's action or an anchor the action
   *   reads is absent; add it or place it earlier.
   * - `base`: the state the action is entered from does not allow it (the feet,
   *   the seat, the heading); change what precedes it.
   * - `rule`: the placed performance breaks a production rule it was given.
   */
  export type Kind =
    | "parameter"
    | "reach"
    | "affordance"
    | "channel"
    | "cut"
    | "participant"
    | "base"
    | "rule";

  /** What an axis accepts: a numeric range or a list of alternatives. */
  export type IFeasible = IAutoMovieErrorFeasible;

  /**
   * The message of a refusal: `performer.act#instance axis: reason; feasible:
   * ...; fix: ...`, the place left out until it is known. The facts of a
   * refusal.
   */
  export interface IProps extends Partial<IAutoMovieMotionHumanRefusal.IWhere> {
    /** Throw at preparation when a playable performance cannot be constructed. */
    structural?: boolean;

    /** The class. */
    kind: IAutoMovieMotionHumanRefusal.Kind;

    /** The arm group whose solve was refused, when the law identifies one. */
    group?: number;

    /** The axis at fault. */
    axis: string;

    /** The value given or measured. */
    value: unknown;

    /**
     * What the axis accepts; null or absent when neither a range nor
     * alternatives apply.
     */
    feasible?: IAutoMovieMotionHumanRefusal.IFeasible | null;

    /** Why it is refused, with the measured numbers. */
    reason: string;

    /** One sentence naming what to change. */
    fix: string;
  }

  /**
   * This refusal with its place in the film, keeping any place it already
   * names: a law that named its own performer or action is not overwritten. A
   * place in the film.
   */
  export interface IWhere {
    /** The performer. */
    performer: string;

    /** The action. */
    act: string;

    /** The occurrence of the action in the performer's chain, from 1. */
    instance: number;
  }
}
