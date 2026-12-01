import type { IAutoMovieMotionHumanEffector } from "./IAutoMovieMotionHumanEffector";
import type { IAutoMovieMotionHumanPhases } from "./IAutoMovieMotionHumanPhases";
import type { IAutoMovieMotionHumanRepeatBetween } from "./IAutoMovieMotionHumanRepeatBetween";
import type { IAutoMovieMotionHumanRepeatTrace } from "./IAutoMovieMotionHumanRepeatTrace";
import type { IAutoMovieMotionHumanRepeatAim } from "./IAutoMovieMotionHumanRepeatAim";
import type { IAutoMovieMotionHumanRepeatAimCentered } from "./IAutoMovieMotionHumanRepeatAimCentered";
import type { IAutoMovieMotionHumanRepeatTwist } from "./IAutoMovieMotionHumanRepeatTwist";
import type { IAutoMovieMotionHumanRepeatPivot } from "./IAutoMovieMotionHumanRepeatPivot";
import type { IAutoMovieMotionHumanRepeatSlide } from "./IAutoMovieMotionHumanRepeatSlide";
import type { IAutoMovieMotionHumanRepeatMeeting } from "./IAutoMovieMotionHumanRepeatMeeting";
import type { IAutoMovieMotionHumanRepeatJoint } from "./IAutoMovieMotionHumanRepeatJoint";

/**
 * Contracts of a repeated stroke (`AutoMovieMotionHumanRepeat`): a wave, a
 * hammer, a saw, a stir, a screwdriver's twist, a handshake's pump.
 */
export namespace IAutoMovieMotionHumanRepeat {
  /** One cycle's movement. */
  export type Stroke =
    | IAutoMovieMotionHumanRepeatBetween
    | IAutoMovieMotionHumanRepeatTrace
    | IAutoMovieMotionHumanRepeatAim
    | IAutoMovieMotionHumanRepeatAimCentered
    | IAutoMovieMotionHumanRepeatTwist
    | IAutoMovieMotionHumanRepeatPivot
    | IAutoMovieMotionHumanRepeatSlide
    | IAutoMovieMotionHumanRepeatMeeting
    | IAutoMovieMotionHumanRepeatJoint;

  /** Alias of {@link IAutoMovieMotionHumanRepeatBetween}. */
  export type IBetween = IAutoMovieMotionHumanRepeatBetween;

  /** Alias of {@link IAutoMovieMotionHumanRepeatTrace}. */
  export type ITrace = IAutoMovieMotionHumanRepeatTrace;

  /** Alias of {@link IAutoMovieMotionHumanRepeatAim}. */
  export type IAim = IAutoMovieMotionHumanRepeatAim;

  /** Alias of {@link IAutoMovieMotionHumanRepeatAimCentered}. */
  export type IAimCentered = IAutoMovieMotionHumanRepeatAimCentered;

  /** Alias of {@link IAutoMovieMotionHumanRepeatTwist}. */
  export type ITwist = IAutoMovieMotionHumanRepeatTwist;

  /** Alias of {@link IAutoMovieMotionHumanRepeatPivot}. */
  export type IPivot = IAutoMovieMotionHumanRepeatPivot;

  /** Alias of {@link IAutoMovieMotionHumanRepeatSlide}. */
  export type ISlide = IAutoMovieMotionHumanRepeatSlide;

  /** Alias of {@link IAutoMovieMotionHumanRepeatMeeting}. */
  export type IMeeting = IAutoMovieMotionHumanRepeatMeeting;

  /** Alias of {@link IAutoMovieMotionHumanRepeatJoint}. */
  export type IJoint = IAutoMovieMotionHumanRepeatJoint;

  /**
   * A stroke repeated a whole number of times over a window.
   *
   * @template Instant The instants the phases name.
   */
  export interface IOf<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;
    /** The stroke. */
    stroke: Stroke;
    /**
     * The point that strokes, for a stroke that names none (a pivot's face, a
     * slide's blade): a hand surface or a held prop's point.
     */
    effector?: IAutoMovieMotionHumanEffector;
    /** How many cycles; a positive whole number. */
    count: number;
    /** The instant the first cycle starts. */
    from: Instant;
    /** The instant the last cycle ends. */
    to: Instant;
    /** The amplitude's shape over the cycles; `flat` when absent. */
    envelope?: "flat" | "sine2";
    /**
     * A prefix naming each cycle's decisive point `<prefix><n>`; no events when
     * absent.
     */
    events?: string;
  }

  /** How long a stroke repeated at a pace lasts. */
  export interface ILength {
    /** The stroke. */
    stroke: Stroke;
    /**
     * The point that strokes, for a pivot, whose arc is swept by it; as
     * `IOf.effector`.
     */
    effector?: IAutoMovieMotionHumanEffector;
    /** How many cycles. */
    count: number;
    /** The pace, metres per second; the defaults key `repeat.speed` when absent. */
    speed?: number;
  }

  /** Where a stroke starts. */
  export interface IStart {
    /** The stroke. */
    stroke: Stroke;
  }
}
