import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type { IAutoMovieMotionFrameTarget } from "./IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionHumanEffector } from "./IAutoMovieMotionHumanEffector";
import type { IAutoMovieMotionHumanEffectorGoal } from "./IAutoMovieMotionHumanEffectorGoal";
import type { IAutoMovieMotionHumanJoints } from "./IAutoMovieMotionHumanJoints";
import type { IAutoMovieMotionHumanMeeting } from "./IAutoMovieMotionHumanMeeting";
import type { IAutoMovieMotionHumanPhases } from "./IAutoMovieMotionHumanPhases";
import type { IAutoMovieMotionHumanTrace } from "./IAutoMovieMotionHumanTrace";

/**
 * Contracts of a repeated stroke (`AutoMovieMotionHumanRepeat`): a wave, a
 * hammer, a saw, a stir, a screwdriver's twist, a handshake's pump.
 */
export namespace IAutoMovieMotionHumanRepeat {
  /** One cycle's movement. */
  export type Stroke =
    | IBetween
    | ITrace
    | IAim
    | IAimCentered
    | ITwist
    | IPivot
    | ISlide
    | IMeeting
    | IJoint;

  /** Between two goals and back. */
  export interface IBetween {
    type: "between";
    /** The goal each cycle starts and ends at. */
    from: IAutoMovieMotionHumanEffectorGoal;
    /** The goal each cycle turns at. */
    to: IAutoMovieMotionHumanEffectorGoal;
  }

  /** Once round a closed path (a stir, a circle wiped). */
  export interface ITrace {
    type: "trace";
    /** The point that follows the path. */
    effector: IAutoMovieMotionHumanEffector;
    /** The path, closed. */
    path: IAutoMovieMotionHumanTrace.Path;
    /** Its frame. */
    frame: IAutoMovieMotionFrameTarget;
  }

  /** A held axis aimed from one side to the other and back (a hose's sweep). */
  export interface IAim {
    type: "aim";
    /** Defaults to alternating between the two named targets. */
    mode?: "between";
    /** The aimed axis's owner: a held prop's site or a hand. */
    effector: IAutoMovieMotionHumanEffector;
    /** The axis, a unit vector in the effector's frame. */
    axis: IAutoMovieVector3;
    /** The two targets swept between. */
    between: readonly [
      IAutoMovieMotionFrameTarget,
      IAutoMovieMotionFrameTarget,
    ];
  }

  /** An axis pointing at a central target before and after each lateral sweep. */
  export interface IAimCentered extends Pick<
    IAim,
    "type" | "effector" | "axis"
  > {
    /** Moves from the target to one side, across to the other and back. */
    mode: "centered";
    /** The target at the centre of the sweep. */
    target: IAutoMovieMotionFrameTarget;
    /** Full yaw about world up through the wrist, in (0, 180) degrees. */
    span: number;
    /**
     * Allow skill and seed to shorten the sweep and redistribute cycle times
     * within the window. Defaults to false, for equal full-span cycles.
     */
    vary?: boolean;
  }

  /** A twist about a held axis and back (a screwdriver). */
  export interface ITwist {
    type: "twist";
    /** The held prop's site whose axis turns. */
    effector: IAutoMovieMotionHumanEffector;
    /** The twist each cycle, degrees, within the forearm's rotation. */
    angle: number;
  }

  /** A face swung about a joint and back onto a goal (a hammer). */
  export interface IPivot {
    type: "pivot";
    /** Where the face lands each cycle. */
    goal: IAutoMovieMotionFrameTarget;
    /** The joint the swing turns about. */
    about: "wrist" | "elbow";
    /** How far it swings out, degrees. */
    angle: number;
  }

  /** Along a line and back (a saw). */
  export interface ISlide {
    type: "slide";
    /** The point the stroke slides through. */
    goal: IAutoMovieMotionFrameTarget;
    /**
     * The line: the held tool's grip-to-face line read through the frame, or a
     * unit vector in the goal's frame.
     */
    along: "line" | IAutoMovieVector3;
    /** The travel each way, metres. */
    travel: number;
  }

  /**
   * A meeting's shared point oscillated (a handshake's pump): the acting
   * performer's role contact frame moved along world up and back each cycle.
   * The point that strokes is the command's `effector`.
   *
   * Every role of the meeting repeats it in its own act over the same film
   * window, so its cycles are equal shares of that window at the nominal
   * amplitude, with no performer's scatter: the joined hands move as one.
   */
  export interface IMeeting {
    type: "meeting";
    /** The shared meeting, which places the acting performer in a role. */
    meeting: IAutoMovieMotionHumanMeeting.IShared;
    /**
     * The travel along world up at each cycle's turn, metres; negative pumps
     * down first.
     */
    amplitude: number;
  }

  /**
   * Clinical angles swung out and back each cycle over the posture beneath (a
   * nod, a head shake, a beckoning curl), for parts no effector goal places.
   */
  export interface IJoint {
    type: "joint";
    /**
     * The angles at the turn of each cycle, degrees by bone, each bone's
     * `[flexion, abduction, twist]`, added to what the posture holds.
     */
    angles: IAutoMovieMotionHumanJoints.Angles;

    /**
     * A second set of angles, degrees by bone as `angles`, swung a quarter
     * cycle after `angles`, so each cycle circles through both sets (a neck
     * roll: flexion, then side bend) and returns to the posture beneath at its
     * end with a continuous rate. The stroke goes out and back along `angles`
     * alone when absent.
     *
     * @todo Not implemented: a stroke given `orbit` throws until its body
     *   lands.
     */
    orbit?: IAutoMovieMotionHumanJoints.Angles;
  }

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
