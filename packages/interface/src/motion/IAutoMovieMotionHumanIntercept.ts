import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type { AutoMovieHumanSide } from "../human/AutoMovieHumanSide";
import type { IAutoMovieMotionHumanDefault } from "./IAutoMovieMotionHumanDefault";
import type { IAutoMovieMotionHumanPhases } from "./IAutoMovieMotionHumanPhases";
import type { IAutoMovieMotionHumanPosture } from "./IAutoMovieMotionHumanPosture";
import type { IAutoMovieMotionHumanReach } from "./IAutoMovieMotionHumanReach";
import type { IAutoMovieMotionHumanVariation } from "./IAutoMovieMotionHumanVariation";

/**
 * Contracts of meeting a moving object and absorbing its momentum
 * (`AutoMovieMotionHumanIntercept`).
 */
export namespace IAutoMovieMotionHumanIntercept {
  /** Where to look for a meeting: the prop, the hands allowed and the window. */
  export interface ISolve {
    /** The moving prop. */
    prop: string;
    /** The hands that may meet it; both when absent. */
    sides?: readonly AutoMovieHumanSide[];
    /** The earliest second the meeting may fall at, since the action's start. */
    from: number;
    /** The latest second the meeting may fall at, since the action's start. */
    to: number;

    /**
     * The throwing action's anchor, whose launch record of the prop the catch
     * meets: the partner's pass, throw, kick or strike. A performer's subject
     * is not an anchor.
     */
    anchor: string;

    /**
     * A meeting second pinned by the law, since the action's start, instead of
     * the earliest; refused with `reach` when the object is beyond reach then.
     */
    at?: number;

    /**
     * The receiver's posture at an action second, seconds since the action's
     * start, for a receiver a walk or a run carries: each candidate second's
     * reach is measured from the shoulder on that posture, and the palm's
     * travel relative to the carried body, so the body's own transport is not
     * hand travel. The entry posture when absent, or the carrier's under an
     * overlay.
     *
     * @todo Not implemented: a solve given `beneath` throws until its body
     *   lands.
     */
    beneath?: (seconds: number) => IAutoMovieMotionHumanPosture;
  }

  /** A solved meeting. */
  export interface IIntercept {
    /** The meeting second, since the action's start. */
    seconds: number;
    /** The meeting point, world metres. */
    point: IAutoMovieVector3;
    /** The hand that meets it. */
    side: AutoMovieHumanSide;
    /** The object's velocity at the meeting, world metres per second. */
    velocity: IAutoMovieVector3;

    /**
     * The hand's travel from its entry place to the meeting point, metres: an
     * aimed approach's reach.
     */
    reach: number;

    /**
     * The object's width across the catching hand, metres: an aimed approach's
     * target width.
     */
    width: number;

    /**
     * The defaults the solve read (the reach margin), which the give's part
     * reports with its own.
     */
    defaults: readonly IAutoMovieMotionHumanDefault.IUse[];

    /**
     * The skill ranges the solve read (the aimed movement's time), which the
     * give's part reports.
     */
    variations: readonly IAutoMovieMotionHumanVariation.IUse[];
  }

  /**
   * A give: the hands carried along the incoming velocity and back after the
   * contact.
   *
   * @template Instant The instants the phases name.
   */
  export interface IGive<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;
    /** The hands that give. */
    sides: readonly AutoMovieHumanSide[];
    /** The meeting the give follows. */
    intercept: IIntercept;
    /** The instant the give ends; the action's end when absent. */
    until?: Instant;
  }

  /**
   * A moving prop taken out of its flight (`AutoMovieMotionHumanIntercept.take`).
   *
   * @template Instant The instants the phases name.
   */
  export interface ITake<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** The moving prop. */
    prop: string;

    /** The hands that close on it, one or two; the meeting's when absent. */
    sides?: readonly AutoMovieHumanSide[];

    /** The meeting `solve` returned. */
    meeting: IIntercept;

    /** The hands start toward the meeting. */
    from: Instant;

    /** The catch; the phases place it on the meeting's second. */
    at: Instant;

    /** The give ends; the action's end when absent. */
    until?: Instant;

    /** Stages after the catch, the prop held; none when absent. */
    stages?: readonly IAutoMovieMotionHumanReach.IStage<Instant>[];
  }
}
