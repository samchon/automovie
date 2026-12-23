import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";
import type { AutoMovieHumanSide } from "../../../human/anatomy/AutoMovieHumanSide";
import type { AutoMovieHumanoidBone } from "../../../skeleton/AutoMovieHumanoidBone";
import type { IAutoMovieMotionGazeAlternation } from "../../command/IAutoMovieMotionGazeAlternation";
import type { IAutoMovieMotionFrameTarget } from "../../frame/IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionPhases } from "../../schedule/IAutoMovieMotionPhases";
import type { IAutoMovieMotionTarget } from "../../target/IAutoMovieMotionTarget";
import type { IAutoMovieMotionHumanPosture } from "../posture/IAutoMovieMotionHumanPosture";
import type { IAutoMovieMotionHumanConversation } from "../templates/interaction/IAutoMovieMotionHumanConversation";
import type {
  IAutoMovieMotionHumanEffectorHeld,
} from "../templates/interaction/IAutoMovieMotionHumanEffectorHeld";
import type { IAutoMovieMotionHumanPhases } from "../timing/IAutoMovieMotionHumanPhases";
import type { IAutoMovieMotionHumanGaze } from "./IAutoMovieMotionHumanGaze";
import type { IAutoMovieMotionHumanQuantity } from "./IAutoMovieMotionHumanQuantity";
import type { IAutoMovieMotionHumanVariation } from "./IAutoMovieMotionHumanVariation";

/**
 * Standing and turning the eyes, head and trunk to a target, either at once or,
 * when cued by something seen or heard, after a seeded reaction time: the orienting
 * response of a bystander.
 *
 * The feet stay planted where they are, and the gaze goal is the eyes' lines on the
 * target, recruited eyes, head and trunk in that order; the target is tracked while
 * the action lasts. Use the gaze layer to look while doing something else; this
 * action is for a gaze that is the whole performance or that must turn the trunk.
 *
 * An uncued look at a target outside the 120 degree field the performer attends
 * ahead (60 degrees either side of the heading) is refused: nothing there could have
 * drawn the look, so the author declares the cue. A cue delays the shift by the
 * performer's simple reaction to it, a visual cue `seen` by sight and an acoustic
 * `signal` by hearing (the generic reaction bands of the variation), and the head
 * and the trunk follow the eyes toward the unforeseen target.
 *
 * Events: `gazeOn`, when the eyes reach the target, and `settled`, when the head and
 * trunk end their turn.
 *
 * @todo Waits for the engine to play a declaration of joint tracks, contacts
 *   and constraints over any rig. Then that declaration replaces this type, and
 *   the name of an act is only its title.
 */
export namespace IAutoMovieMotionHumanLook {
  /**
   * Parameters of a look: the target, which segments may join, the cue that drew the
   * look and how long the action lasts.
   */
  export interface IParams {
    /** What to look at. */
    target: IAutoMovieMotionTarget;

    /** Which segments may join; `auto` when absent. */
    recruit?: IAutoMovieMotionHumanGaze.Recruit;

    /** What drew the look; an immediate, willed look when absent. */
    cue?: "seen" | "signal";

    /**
     * How long the action lasts, seconds, positive; 0.6 s after `settled` when
     * absent.
     *
     * @exclusiveMinimum 0
     */
    duration?: number;
  }

  /**
   * A look at a frame target over a window of an act: the eyes' lines brought onto
   * the target's origin, the eyes, the head and the trunk recruited in that order as
   * far as `recruit` lets them.
   *
   * Each part turns in and back on its own time, the shift's measure at the window's
   * opening, unless `rise` or `fall` states one: then the head and the trunk take the
   * stated ramp, and the eyes the shorter of it and their own. A `cue` starts the head
   * and the trunk after the eyes. `peak` scales the whole look.
   *
   * @template Instant The instants the phases name.
   */
  export interface IAt<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > extends IAutoMovieMotionPhases.IInfluence<Instant> {
    /** The act's phases, whose instants the window names. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** What is looked at: the target's origin. */
    target: IAutoMovieMotionFrameTarget;

    /** Publish this event when the opening saccade reaches its target. */
    arrival?: string;

    /**
     * How far to either side of the heading the target may stand as the window opens,
     * degrees. A target beyond it is refused as unseen. Any bearing when absent.
     *
     * @exclusiveMinimum 0
     * @maximum 180
     */
    field?: number;

    /**
     * Which segments may join; `auto`, the eyes, the head and the trunk, when absent.
     */
    recruit?: IAutoMovieMotionHumanGaze.Recruit;

    /**
     * What drew the look. `seen` or `signal` is a target that appeared where or when
     * the performer could not foresee, a movement caught at the edge of sight or a
     * sound: the eyes start at the window's opening and the head and the trunk 0.0325 s
     * later, inside the 25 to 40 ms by which the saccade leads the head toward an
     * unpredictable target (Zangemeister and Stark 1982). Absent, the look is willed
     * toward a place the performer knows, and the head starts with the eyes, as it
     * starts with or before them toward a predictable target (Moschner and Zangemeister
     * 1993).
     */
    cue?: "seen" | "signal";

    /**
     * `live` reads the target at every second, so the gaze pursues a moving target;
     * `frozen` reads it once, at the window's opening second. `live` when absent.
     */
    track?: "frozen" | "live";

    /**
     * For a `live` target on another performer, how many seconds earlier its pose is
     * read: the looker's reaction delay, which skill can change. None when absent.
     */
    delay?: number | IAutoMovieMotionHumanQuantity;

    /**
     * The arms that hang free while the trunk turns, let out as a swinging arm is so
     * the turn does not carry them across the thighs, and never nearer the body than in
     * the quiet stance. Name only arms no other part holds; none when absent.
     */
    hanging?: readonly AutoMovieHumanSide[];

    /**
     * The quiet eye of an aimed movement (a throw, a putt, a shot): the gaze is on the
     * target the performer's quiet-eye duration (longer for an elite, Vickers 1996)
     * before the movement opens, and held until its decisive instant. The window then
     * opens early enough and closes late enough for both, within the act; as given when
     * absent.
     */
    quiet?: IAutoMovieMotionHumanLook.IQuietEye<Instant>;
  }

  /**
   * The movement a look's quiet eye serves.
   *
   * @template Instant The instants the phases name.
   */
  export interface IQuietEye<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The instant the aimed movement opens. */
    opens: Instant;

    /** The movement's decisive instant (the release, the impact). */
    decisive: Instant;
  }

  /**
   * A head tilted, and turned when asked, toward one shoulder over a window of an
   * act and back, with no target to look at.
   *
   * @template Instant The instants the phases name.
   */
  export interface ITilt<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > extends IAutoMovieMotionPhases.IInfluence<Instant> {
    /** The act's phases, whose instants the window names. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /**
     * The roll at the influence's full weight, degrees of lateral flexion, positive
     * toward `toward`. A number fixes the roll. A range or a quantity is read at the
     * performer's skill, in degrees.
     */
    roll:
      | number
      | IAutoMovieMotionHumanVariation.IRange
      | IAutoMovieMotionHumanQuantity;

    /**
     * The turn off the facing at the influence's full weight, degrees about the
     * neck's long axis, positive toward `toward`. None when absent.
     */
    yaw?: number | IAutoMovieMotionHumanQuantity;

    /** The shoulder a positive roll or turn approaches. Left when absent. */
    toward?: AutoMovieHumanSide;
  }

  /**
   * An axis pointed at a target over a window of an act: a bone's axis (a pointing
   * finger, the head's line) or a held prop's (a torch's beam, a muzzle) turned onto
   * the target by the chain of joints from `root` to the bone that carries it, each
   * within its range.
   *
   * @template Instant The instants the phases name.
   */
  export interface IAim<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > extends IAutoMovieMotionPhases.IInfluence<Instant> {
    /** The act's phases, whose instants the window names. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /**
     * What carries the axis: one of the performer's bones, or a prop a hand holds as
     * the act begins (one of its sites, or its origin), carried by that hand.
     */
    effector: IAutoMovieMotionHumanLook.IBone | IAutoMovieMotionHumanEffectorHeld;

    /**
     * The aimed axis, a unit vector in the effector's frame: the bone's rest frame, or
     * the held site's frame (+Y out of the site).
     */
    axis: IAutoMovieVector3;

    /**
     * The chain's root: the first joint that turns. It is the carrying bone or one of
     * its ancestors (`rightUpperArm` for a pointing arm, `neck` for the head's line,
     * `rightHand` for a wrist alone).
     */
    root: AutoMovieHumanoidBone;

    /** What is aimed at: the target's origin. */
    target: IAutoMovieMotionFrameTarget;

    /**
     * `live` reads the target at every second, so the axis follows a moving target;
     * `frozen` reads it once, at the window's opening second. `live` when absent.
     */
    track?: "frozen" | "live";

    /**
     * For a `live` target on another performer, how many seconds earlier its pose is
     * read: the aimer's reaction delay. None when absent.
     */
    delay?: number;
  }

  /** One of the performer's bones, carrying an aimed axis. */
  export interface IBone {
    /** The variant. */
    type: "bone";

    /** The bone. */
    bone: AutoMovieHumanoidBone;
  }

  /** What a gaze shift is measured on. */
  export interface IMeasure {
    /** What is looked at: the target's origin. */
    target: IAutoMovieMotionFrameTarget;

    /**
     * Which segments may join; `auto`, the eyes, the head and the trunk, when absent.
     */
    recruit?: IAutoMovieMotionHumanGaze.Recruit;

    /**
     * What drew the look, as the look's cue: with a cue, the head's and the trunk's
     * turn times count from the eyes' start, so they include the lag by which the head
     * and the trunk follow the eyes. A willed look when absent.
     */
    cue?: "seen" | "signal";

    /** Seconds since the action's start at which the shift is read. */
    time: number;

    /**
     * The posture the shift starts from; the posture the action is entered in when
     * absent.
     */
    posture?: IAutoMovieMotionHumanPosture;
  }

  /**
   * A gaze shift's direction and its parts' turn times.
   *
   * The direction is the target's from the eyes' midpoint in the hips' frame. The
   * eyes take a saccade of the amplitude, no larger than twice their share before the
   * head joins, on the main sequence: 2.2 ms per degree plus 21 ms (Bahill, Clark and
   * Stark 1975; Freedman and Sparks 1997 for the eyes' saturation). The head and the
   * trunk each take 0.15 s plus 0.004 s per degree of their own share of the shift
   * (provisional; head turns are slower than saccades and lengthen with amplitude,
   * Zangemeister and Stark 1981).
   */
  export interface IMeasured {
    /** The direction's yaw, degrees, positive toward the performer's left. */
    yaw: number;

    /** The direction's pitch, degrees, positive down. */
    pitch: number;

    /** The eyes' turn time, seconds. */
    eyes: number;

    /** The head's turn time, seconds. */
    head: number;

    /** The trunk's turn time, seconds. */
    trunk: number;
  }

  /** How a person divides a turn between a face and looks away from it. */
  export interface IGlanceHabit {
    /** The division while they speak. */
    speaking: IGlanceShare;

    /** The division while they listen. */
    listening: IGlanceShare;
  }

  /** One division of a turn. */
  export interface IGlanceShare {
    /**
     * Mean seconds of a look at the face.
     *
     * @exclusiveMinimum 0
     */
    face: number;

    /**
     * Mean seconds of a look away.
     *
     * @exclusiveMinimum 0
     */
    away: number;

    /** The relative weights of the directions looked away to. */
    directions: IAutoMovieMotionGazeAlternation.IAside["directions"];
  }

  /** One person's glances through a conversation with one partner. */
  export interface IGlances {
    /** The person whose gaze it is. */
    subject: string;

    /** The partner they talk with. */
    partner: string;

    /** How the person divides their looks. */
    habit: IGlanceHabit;

    /** The speaking turns, ordered by nonnegative film seconds. */
    turns: readonly IAutoMovieMotionHumanConversation.ITurn[];
  }

  /** One person's glances through a group conversation. */
  export interface IGroupGlances {
    /** The person whose gaze it is. */
    subject: string;

    /** How the person divides their looks. */
    habit: IGlanceHabit;

    /** The speaking turns, ordered by nonnegative film seconds, without overlap. */
    turns: readonly IAutoMovieMotionHumanConversation.IGroupTurn[];
  }
}
