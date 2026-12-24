import type {
  IAutoMovieBodyMeasure,
  IAutoMovieCompilerLocation,
  IAutoMovieHumanInput,
  IAutoMovieModelDeclaration,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionPerformance,
  IAutoMoviePhysicalShape,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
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
 */
export interface IMotionFeatureCase
  extends Omit<IAutoMovieMotionPerformance, "type" | "id" | "performers"> {
  /** The declaration that owns the performance. */
  location?: IAutoMovieCompilerLocation;

  /** One track per participant, in any order; absent only where `fitted` gives it. */
  composition?: AutoMovieMotionHumanChainCore | readonly AutoMovieMotionHumanChainCore[];

  /**
   * What is placed by the first performer's own body, such as a ball that hangs
   * at the brow or a mark before the chest. It takes the place of the same
   * fields above, so one case fits every body.
   */
  fitted?(body: IAutoMovieBodyMeasure): Partial<Pick<IMotionFeatureCase, "composition" | "props" | "solids">>;

  /** Local shapes drawn for the corresponding prop ids. */
  solids?: Readonly<Record<string, readonly IAutoMoviePhysicalShape[]>>;

  /**
   * Seconds between the drawn frames; a quarter when absent. A film of many
   * repeats draws fewer.
   *
   * @exclusiveMinimum 0
   */
  drawn?: number;

  /** Unique, in kebab case, starting with the action's family. */
  name: string;

  /** The draw seed; the case's name when absent. */
  seed?: string;

  /** The people, at least one. */
  performers: readonly IMotionFeatureCase.IPerformer[];

  /** Place the cast or props from one measured site on the declared model. */
  placement?: {
    model: IAutoMovieModelDeclaration;
    site: string;
    rig?: IAutoMovieMotionPerformance.IPerformer;
    /** Read the site in this world frame, or in model space when omitted. */
    frame?: IAutoMovieTransform;
    place(point: IAutoMovieVector3): Partial<Pick<IMotionFeatureCase, "performers" | "props">>;
    /** Continue a single pickup track from the measured contact. */
    continueWith?(track: AutoMovieMotionHumanChainCore, point: IAutoMovieVector3): AutoMovieMotionHumanChainCore;
  };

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
    extends Partial<NonNullable<IAutoMovieMotionPerformance.IPerformer["profile"]>> {
    /** Entry floor mark in metres. */
    at?: IAutoMovieVector3;

    /**
     * What is added to `at` in body measures, so that people stand as far apart
     * for every body as the act asks: an arm's length, or half a chest. The
     * shares are of the first performer unless a length names its `person`.
     */
    spaced?: Partial<Record<"x" | "y" | "z", Pick<IAutoMovieMotionFrameTargetProportional.ILength, "person" | "shares" | "metres">>>;

    /** Entry heading in degrees. */
    yaw?: number;
    /** Their subject. */
    subject: string;

    /** What moves over their actions, such as breath; nothing when absent. */
    layers?: IAutoMovieMotionPerformance.IPerformer["layers"];

    /** How their face carries several tiers at once. Absent on a face where no two of them meet. */
    face?: IAutoMovieMotionPerformance.IPerformer["face"];

    /** A survey case name or one person's complete, independently sourced declaration. */
    body: string | IAutoMovieHumanInput;
  }

  /**
   * An instant of the played film: an event of the first performer by name, an
   * event of a named performer, a bound of the film, a share of the way between
   * two of them, or some seconds after one.
   */
  export type Instant = string | IEvent | IFilm | IShare | IAfter;

  /** An event an action publishes. */
  export interface IEvent {
    /** An event. */
    type: "event";

    /** Whose action publishes it. */
    subject: string;

    /** The event's name, or `start` or `end` for a bound of the action's played interval. */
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

  /**
   * A second between two instants, such as the turn of a repeated stroke: two
   * nods turn a quarter and three quarters of the way through.
   */
  export interface IShare {
    /** A share of the way. */
    type: "share";

    /** The instant at share 0. */
    from: Instant;

    /** The instant at share 1. */
    to: Instant;

    /**
     * The share of the way from `from` to `to`.
     *
     * @minimum 0
     * @maximum 1
     */
    share: number;
  }

  /** A second some time after an instant, such as a thrown ball's stated arrival. */
  export interface IAfter {
    /** A stated time later. */
    type: "after";

    /** The instant it counts from. */
    of: Instant;

    /**
     * Seconds after it.
     *
     * @minimum 0
     */
    seconds: number;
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
