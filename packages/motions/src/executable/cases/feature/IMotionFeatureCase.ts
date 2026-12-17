import type {
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPerformer,
} from "@automovie/interface";

import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/**
 * One public action played through the compiler, and what it promises.
 *
 * A case is data. It states who plays what and the one or two outcomes that
 * belong to this action alone. `checkMotionFeatureCase` plays it and judges the
 * bounds every motion must keep on its own: contact, slip, clearance, joint
 * range, continuity and balance. State none of those here.
 *
 * Compute no expected value. Name the same place, mark or prop the action was
 * given.
 *
 * @example
 *   const mark = { x: 0, y: 0, z: 0.9 };
 *   const leap: IMotionFeatureCase = {
 *     name: "jump-forward",
 *     performers: [{ subject: "a", body: "m-average" }],
 *     composition: AutoMovieMotionHumanChain.subject("a").play({
 *       name: "jump",
 *       template: AutoMovieMotionHumanJumping.jump,
 *       params: { to: mark },
 *     }).node,
 *     promises: [
 *       {
 *         type: "height",
 *         bones: ["leftFoot", "rightFoot"],
 *         during: { type: "at", instants: ["apex"] },
 *         minimum: 0,
 *       },
 *     ],
 *   };
 */
export interface IMotionFeatureCase
  extends Omit<IAutoMovieMotionHumanPerformance.IInput, "performers" | "seed"> {
  /** Unique, in kebab case, starting with the action's family. */
  name: string;

  /** The draw seed; the case's name when absent. */
  seed?: string;

  /** The people, at least one. */
  performers: readonly IMotionFeatureCase.IPerformer[];

  /** What this action alone promises, at least one. */
  promises: readonly IMotionFeaturePromise[];
}

/** Parts of {@link IMotionFeatureCase}. */
export namespace IMotionFeatureCase {
  /**
   * One person. Absent, they stand at the origin facing +Z with a trained
   * skill.
   */
  export interface IPerformer
    extends Partial<Omit<IAutoMovieMotionHumanPerformer, "body" | "subject">> {
    /** Their subject. */
    subject: string;

    /** Their body: a name of `MotionBodies.SWEEP`, such as `m-average`. */
    body: string;
  }

  /**
   * An instant of the played film: an event of the first performer by name, an
   * event of a named performer, or a bound of the film.
   */
  export type Instant = string | IEvent | IFilm;

  /** An event an action publishes. */
  export interface IEvent {
    /** An event. */
    type: "event";

    /** Whose action publishes it. */
    subject: string;

    /** The event's name. */
    event: string;

    /** The action's name; the first action with the event when absent. */
    action?: string;
  }

  /** The first or the last second of the film. */
  export interface IFilm {
    /** A bound of the film. */
    type: "film";

    /** Which bound. */
    bound: "start" | "end";
  }

  /** When a promise is judged. */
  export type Span = IAt | IBetween;

  /** At each of these instants. */
  export interface IAt {
    /** Single instants. */
    type: "at";

    /** The instants, at least one. */
    instants: readonly Instant[];
  }

  /** Throughout an interval, both ends included. */
  export interface IBetween {
    /** An interval. */
    type: "between";

    /** The first instant. */
    from: Instant;

    /** The last instant, not before `from`. */
    to: Instant;
  }
}
