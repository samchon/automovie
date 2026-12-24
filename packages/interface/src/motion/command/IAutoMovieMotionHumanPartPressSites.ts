import type { AutoMovieHumanSide } from "../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieMotionFrameTarget } from "../frame/IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionFrameTargetString } from "../frame/IAutoMovieMotionFrameTargetString";
import type { IAutoMovieMotionHumanHand } from "../human/hand/IAutoMovieMotionHumanHand";

/**
 * Press sites with the digits of one or both hands.
 *
 * The compiler chooses the hand, the digit and the alternative a contact leaves
 * open, and paces contacts without a time from the performer's skill. It emits
 * `press1` through `pressN`.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartPressSites<
  Instant extends string = string,
> {
  /** The operation that produces the part. */
  readonly type: "pressSites";

  /** The contacts, the hand and the instants of the whole row. */
  readonly props: IAutoMovieMotionHumanPartPressSites.IProps<Instant>;
}

/** Inputs of {@link IAutoMovieMotionHumanPartPressSites}. */
export namespace IAutoMovieMotionHumanPartPressSites {
  /** The contacts, the hand and the instants of the whole row. */
  export interface IProps<Instant extends string = string> {
    /**
     * The contacts, every one with a time or none. Contacts without a time are
     * pressed in this order.
     *
     * @minItems 1
     */
    readonly contacts: readonly IContact<Instant>[];

    /** The hand of a contact that names none; chosen when absent. */
    readonly side?: AutoMovieHumanSide;

    /** The instant the hands leave for the first contact. */
    readonly start: Instant;

    /** The instant the contacts' seconds count from; `start` when absent. */
    readonly time?: Instant;

    /** The instant the hands are back; they stay when absent. */
    readonly end?: Instant;

    /**
     * Move only the digits and leave the arms as the parts beneath hold them. The
     * arms carry the hands over the sites when absent.
     */
    readonly arms?: "kept";
  }

  /** An instant of the clock, or seconds since the row's `time`. */
  export type ITime<Instant extends string = string> = Instant | number;

  /** A place to press, its +Y out of the site. */
  export type ITarget =
    | IAutoMovieMotionFrameTarget
    | IAutoMovieMotionFrameTargetString;

  /** One press on a site. */
  export interface IContact<Instant extends string = string> {
    /** The pressed place, or the places the compiler may choose from. */
    readonly target: ITarget | readonly ITarget[];

    /**
     * Contacts of one name take the place at the same position of their lists,
     * such as the string one hand stops and the other sounds.
     */
    readonly choice?: string;

    /** The digit that presses; chosen when absent. */
    readonly digit?: IAutoMovieMotionHumanHand.DigitSurface;

    /** The hand that presses; the row's `side` when absent. */
    readonly side?: AutoMovieHumanSide;

    /**
     * How far the site goes down, metres; the default `press.travel` when absent.
     *
     * @minimum 0
     */
    readonly travel?: number;

    /** The articulation of the target's prop that goes down with the tip. */
    readonly drive?: string;

    /**
     * When the site is fully down. Contacts with the same time are pressed
     * together.
     */
    readonly time?: ITime<Instant>;

    /**
     * The seconds the site stays down, or the instant it starts up; the default
     * `press.hold` when absent.
     */
    readonly hold?: ITime<Instant>;

    /** When the tip first touches the site at rest; chosen when absent. */
    readonly touch?: ITime<Instant>;

    /** When the site is back at rest; chosen when absent. */
    readonly rest?: ITime<Instant>;

    /**
     * Seconds of waiting before this press.
     *
     * @minimum 0
     */
    readonly after?: number;
  }
}
