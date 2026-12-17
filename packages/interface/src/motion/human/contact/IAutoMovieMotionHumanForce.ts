import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";
import type { AutoMovieHumanoidRegion } from "../../../skeleton/AutoMovieHumanoidRegion";
import type { IAutoMovieMotionFrameTarget } from "../../frame/IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionHumanImpulse } from "../templates/interaction/IAutoMovieMotionHumanImpulse";
import type { IAutoMovieMotionHumanSustainedForce } from "../templates/interaction/IAutoMovieMotionHumanSustainedForce";
import type { IAutoMovieHumanForceSite } from "./IAutoMovieHumanForceSite";
import type { IAutoMovieMotionHumanForceImpulseInput } from "./IAutoMovieMotionHumanForceImpulseInput";
import type { IAutoMovieMotionHumanForceSustainedInput } from "./IAutoMovieMotionHumanForceSustainedInput";

/**
 * A force input acting on a performer: an instantaneous impulse or a sustained
 * force over film time. The discriminated records preserve their different
 * physical units and clocks.
 */
export type IAutoMovieMotionHumanForce =
  | IAutoMovieMotionHumanImpulse
  | IAutoMovieMotionHumanSustainedForce;

/**
 * Props of AutoMovieMotionHumanForce, the force exchanged through grips: the
 * pull that draws a partner off balance (kuzushi), the lean that resists it and
 * a throw's rotation about the thrower's fulcrum.
 */
export namespace IAutoMovieMotionHumanForce {
  /**
   * A force as authored, whose site and sustained value may still use their
   * untagged forms; preparation tags both.
   */
  export type IInput =
    | IAutoMovieMotionHumanForceImpulseInput
    | IAutoMovieMotionHumanForceSustainedInput;

  /**
   * A pull through grips on a partner, with its reaction on the puller.
   *
   * @template Instant The named instants of the clock.
   */
  export interface IExert<Instant extends string = string> {
    /** The pulled partner; another performer than the acting one. */
    readonly subject: string;

    /** The grip sites on the partner; the pull is spread equally over them. */
    readonly sites: readonly IAutoMovieHumanForceSite.Input[];

    /**
     * Where the reaction acts on the puller: the gripping hand, or the point
     * between both hands.
     */
    readonly at: IAutoMovieMotionFrameTarget;

    /** The horizontal pull direction on the partner, unit, world. */
    readonly direction: IAutoMovieVector3;

    /**
     * Newtons in all. Absent, it is the constant pull that breaks the partner's
     * base at `end`.
     *
     * @exclusiveMinimum 0
     */
    readonly force?: number;

    /** The instant the pull starts. */
    readonly start: Instant;

    /** The instant it ends. */
    readonly end: Instant;
  }

  /**
   * How a pulled body answers the pull: it resists by a counter-lean, or is
   * drawn along the pull until its base breaks.
   */
  export type Outcome = "resist" | "drawn";

  /**
   * A throw's entry (tsukuri): the thrower brings its fulcrum under the region
   * of the partner that turns over it.
   *
   * @template Instant The named instants of the clock.
   */
  export interface IEnter<Instant extends string = string> {
    /** The partner the throw turns. */
    readonly partner: string;

    /** The thrower's own region the partner turns over, such as `rightHip`. */
    readonly fulcrum: AutoMovieHumanoidRegion;

    /** The partner's region that lies on the fulcrum, such as `abdomen`. */
    readonly on: AutoMovieHumanoidRegion;

    /** The instant the entry starts. */
    readonly start: Instant;

    /** The instant the fulcrum stands under the partner. */
    readonly end: Instant;
  }

  /**
   * A body's answer to the sustained forces on it.
   *
   * @template Instant The named instants of the clock.
   */
  export interface IRespond<Instant extends string = string> {
    /**
     * The instant the answer begins. It answers the forces open then, or the
     * first to open after it.
     */
    readonly start: Instant;

    /** The instant the answer ends. */
    readonly end: Instant;

    /** The outcome; decided by the forces when absent. */
    readonly outcome?: Outcome;

    /**
     * An impulse on the body at `start`, newton-seconds in the world. The body
     * steps when its base cannot absorb it. Only the film's own forces act when
     * absent.
     */
    readonly impulse?: IAutoMovieVector3;

    /** The fulcrum a drawn body turns over; it falls freely when absent. */
    readonly over?: IFulcrum;
  }

  /** A thrower's fulcrum: the region of the thrower's body a drawn body turns over. */
  export interface IFulcrum {
    /** The thrower. */
    readonly by: string;

    /** The thrower's region the body turns over, such as `rightHip`. */
    readonly fulcrum: AutoMovieHumanoidRegion;

    /** The region of the thrown body that bears on it; `abdomen` when absent. */
    readonly on?: AutoMovieHumanoidRegion;
  }

  /**
   * A drawn body turned over a thrower's fulcrum.
   *
   * @template Instant The named instants of the clock.
   */
  export interface IPivot<Instant extends string = string> extends IFulcrum {
    /** The instant the pull begins to draw the body. */
    readonly start: Instant;

    /** The instant the turn ends. */
    readonly end: Instant;
  }
}
