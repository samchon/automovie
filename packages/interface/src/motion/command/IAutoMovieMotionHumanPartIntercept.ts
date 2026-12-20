import type { IAutoMovieMotionPerformance } from "../IAutoMovieMotionPerformance";
import type { IAutoMovieMotionHumanPartInterceptGrip } from "./IAutoMovieMotionHumanPartInterceptGrip";
import type { IAutoMovieMotionHumanPartInterceptPalms } from "./IAutoMovieMotionHumanPartInterceptPalms";
import type { IAutoMovieMotionHumanPartInterceptPocket } from "./IAutoMovieMotionHumanPartInterceptPocket";
import type { IAutoMovieMotionHumanPartInterceptSurface } from "./IAutoMovieMotionHumanPartInterceptSurface";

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
  readonly props: IAutoMovieMotionHumanPartIntercept.IProps<Instant>;
}

export namespace IAutoMovieMotionHumanPartIntercept {
  export interface IProps<Instant extends string> {
    /** The moving prop. */
    readonly prop: string;

    /** The anchor of the action that launches it. */
    readonly against: IAutoMovieMotionPerformance.IActionKey;

    /** What receives the prop. */
    readonly receiver:
      | IAutoMovieMotionHumanPartInterceptGrip
      | IAutoMovieMotionHumanPartInterceptPalms
      | IAutoMovieMotionHumanPartInterceptPocket
      | IAutoMovieMotionHumanPartInterceptSurface;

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
  }
}
