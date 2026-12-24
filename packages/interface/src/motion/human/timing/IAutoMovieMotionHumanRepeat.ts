import type { IAutoMovieMotionManner } from "../../profile/IAutoMovieMotionManner";
import type { IAutoMovieMotionHumanEffector } from "../templates/interaction/IAutoMovieMotionHumanEffector";
import type { IAutoMovieMotionHumanPhases } from "./IAutoMovieMotionHumanPhases";
import type { IAutoMovieMotionHumanRepeatAim } from "./IAutoMovieMotionHumanRepeatAim";
import type { IAutoMovieMotionHumanRepeatAimCentered } from "./IAutoMovieMotionHumanRepeatAimCentered";
import type { IAutoMovieMotionHumanRepeatBetween } from "./IAutoMovieMotionHumanRepeatBetween";
import type { IAutoMovieMotionHumanRepeatJoint } from "./IAutoMovieMotionHumanRepeatJoint";
import type { IAutoMovieMotionHumanRepeatMeeting } from "./IAutoMovieMotionHumanRepeatMeeting";
import type { IAutoMovieMotionHumanRepeatOrbit } from "./IAutoMovieMotionHumanRepeatOrbit";
import type { IAutoMovieMotionHumanRepeatPivot } from "./IAutoMovieMotionHumanRepeatPivot";
import type { IAutoMovieMotionHumanRepeatSlide } from "./IAutoMovieMotionHumanRepeatSlide";
import type { IAutoMovieMotionHumanRepeatTrace } from "./IAutoMovieMotionHumanRepeatTrace";
import type { IAutoMovieMotionHumanRepeatTwist } from "./IAutoMovieMotionHumanRepeatTwist";

/**
 * Contracts of a repeated stroke (`AutoMovieMotionHumanRepeat`): a wave, a
 * hammer, a saw, a stir, a screwdriver's twist, a handshake's pump.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export namespace IAutoMovieMotionHumanRepeat {
  /**
   * One cycle's movement at the action's full size. In free space, the manner
   * of the clock it plays on scales its excursion by the extent of
   * {@link IAutoMovieMotionManner}. A stroke on a solid place keeps its size.
   */
  export type IStroke =
    | IAutoMovieMotionHumanRepeatBetween
    | IAutoMovieMotionHumanRepeatTrace
    | IAutoMovieMotionHumanRepeatAim
    | IAutoMovieMotionHumanRepeatAimCentered
    | IAutoMovieMotionHumanRepeatTwist
    | IAutoMovieMotionHumanRepeatPivot
    | IAutoMovieMotionHumanRepeatSlide
    | IAutoMovieMotionHumanRepeatMeeting
    | IAutoMovieMotionHumanRepeatJoint
    | IAutoMovieMotionHumanRepeatOrbit;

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
    stroke: IStroke;
    /**
     * The point that strokes, for a stroke that names none (a pivot's face, a
     * slide's blade): a hand surface or a held prop's point.
     */
    effector?: IAutoMovieMotionHumanEffector;
    /**
     * How many cycles; a positive whole number.
     *
     * @exclusiveMinimum 0
     * @multipleOf 1
     */
    count: number;
    /** The instant the first cycle starts. */
    start: Instant;
    /** The instant the last cycle ends. */
    end: Instant;
    /** The amplitude's shape over the cycles; `flat` when absent. */
    envelope?: "flat" | "sine2";
    /**
     * A prefix naming each cycle's decisive point `<prefix><n>`; no events when
     * absent.
     */
    events?: string;
    /** An independent name for the first decisive point, without numbering. */
    firstEvent?: string;

    /**
     * The pace in metres per second for a phase as long as the strokes; the
     * default `repeat.speed` when absent.
     *
     * @exclusiveMinimum 0
     */
    speed?: number;

    /**
     * Seconds of one cycle for a phase as long as the strokes, in place of a
     * pace.
     *
     * @exclusiveMinimum 0
     */
    cycleSeconds?: number;
  }

  /** How long a stroke repeated at a pace lasts. */
  export interface ILength {
    /** The stroke. */
    stroke: IStroke;
    /**
     * The point that strokes, for a pivot, whose arc is swept by it; as
     * `IOf.effector`.
     */
    effector?: IAutoMovieMotionHumanEffector;
    /** How many cycles. */
    count: number;
    /** The pace, metres per second; the defaults key `repeat.speed` when absent. */
    speed?: number;
    /** An authored cycle duration in seconds, used in place of the pace. */
    cycleSeconds?: number;
  }
}
