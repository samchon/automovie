import type { AutoMovieHumanSide } from "../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieMotionPerformance } from "../IAutoMovieMotionPerformance";
import type { IAutoMovieMotionFrameTargetWorn } from "../frame/IAutoMovieMotionFrameTargetWorn";

/**
 * Meet a prop in flight, take its momentum and keep or let go of it.
 *
 * The compiler reads the flight from the launch the other action publishes,
 * keeps the receiving hands out of what the prop bounces off, and leaves the
 * `caught` event at the contact and `secured` where the give turns back.
 */
export interface IAutoMovieMotionHumanPartIntercept<
  Instant extends string = string,
> {
  /** The operation that produces the part. */
  readonly type: "intercept";

  /** The prop, its launch, the receiving hands and the instants. */
  readonly props: {
    /** The moving prop. */
    readonly prop: string;

    /** The anchor of the action that launches it. */
    readonly against: IAutoMovieMotionPerformance.IActionKey;

    /** What receives the prop. */
    readonly receiver:
      | IAutoMovieMotionHumanPartIntercept.IGrip
      | IAutoMovieMotionHumanPartIntercept.IPalms
      | IAutoMovieMotionHumanPartIntercept.IPocket
      | IAutoMovieMotionHumanPartIntercept.ISurface;

    /**
     * Seconds after the launch at which the prop is met; the earliest the body
     * can make when absent.
     *
     * @exclusiveMinimum 0
     */
    readonly after?: number;

    /** The hands start toward the meeting; the action's start when absent. */
    readonly start?: Instant;

    /** The prop is met. */
    readonly time: Instant;

    /** The give ends; the action's end when absent. */
    readonly end?: Instant;
  };
}

/** The receivers of {@link IAutoMovieMotionHumanPartIntercept}. */
export namespace IAutoMovieMotionHumanPartIntercept {
  /** One hand that closes on the prop's grip and keeps it. */
  export interface IGrip {
    /** The variant's tag. */
    readonly type: "grip";

    /** The hand; the one that meets the prop first when absent. */
    readonly side?: AutoMovieHumanSide;
  }

  /** Both palms, which keep the prop between them. */
  export interface IPalms {
    /** The variant's tag. */
    readonly type: "palms";
  }

  /** A worn glove's pocket, which keeps the prop. */
  export interface IPocket {
    /** The variant's tag. */
    readonly type: "pocket";

    /** The glove and its pocket. */
    readonly target: IAutoMovieMotionFrameTargetWorn;

    /** The hand that wears it. */
    readonly side: AutoMovieHumanSide;
  }

  /** Hands that stop the prop and give with it, without keeping it. */
  export interface ISurface {
    /** The variant's tag. */
    readonly type: "surface";

    /**
     * The hands.
     *
     * @minItems 1
     */
    readonly sides: readonly AutoMovieHumanSide[];
  }
}
