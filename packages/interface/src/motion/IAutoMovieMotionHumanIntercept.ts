import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type { AutoMovieHumanSide } from "../human/AutoMovieHumanSide";
import type { IAutoMovieMotionHumanDefault } from "./IAutoMovieMotionHumanDefault";
import type { IAutoMovieMotionHumanPhases } from "./IAutoMovieMotionHumanPhases";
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
}
