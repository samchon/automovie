import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMotionPerformance } from "../IAutoMovieMotionPerformance";
import type { IAutoMovieMotionHumanPartInterceptGrip } from "./IAutoMovieMotionHumanPartInterceptGrip";
import type { IAutoMovieMotionHumanPartInterceptPalms } from "./IAutoMovieMotionHumanPartInterceptPalms";
import type { IAutoMovieMotionHumanPartInterceptPocket } from "./IAutoMovieMotionHumanPartInterceptPocket";
import type { IAutoMovieMotionHumanPartInterceptSurface } from "./IAutoMovieMotionHumanPartInterceptSurface";

/**
 * Meet a prop in flight, take its momentum and keep or let go of it.
 *
 * Resolve exactly one launch of the prop by the named action in the same
 * performance. Its trajectory up to contact must be independent of the
 * receiver. Exclude the receiving hands from the incoming bounce surfaces.
 * At `caught`, read the incoming limit of flight and transfer the prop
 * continuously to the receiver. The give ends at `secured`.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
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
     * Positive finite seconds after launch or a crossing measured from it.
     * Omission asks for the earliest reachable meeting.
     */
    readonly after?: number | IAutoMovieMotionHumanPartIntercept.ICrossing;

    /** The hands start toward the meeting; the action's start when absent. */
    readonly start?: Instant;

    /**
     * Contact instant. For an operation ending at `caught`, subtract the
     * approach opening from the absolute launch time plus the meeting delay.
     * Refuse a nonpositive approach or a conflicting authored instant.
     */
    readonly time: Instant;

    /** The give ends; the action's end when absent. */
    readonly end?: Instant;
  }

  /** Use the same sphere-centre crossing as the release observation. */
  export interface ICrossing {
    readonly type: "crossing";

    /**
     * World point in metres on the vertical plane perpendicular to the
     * nonzero horizontal launch velocity. Meet the actual sphere centre
     * where it crosses that plane, including any rotated local offset.
     * Require a positive delay on the first free gravity-only leg, up to
     * and including its incoming closing limit.
     */
    readonly point: IAutoMovieVector3;
  }
}
