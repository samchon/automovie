import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type { AutoMovieHumanSide } from "../human/AutoMovieHumanSide";
import type { AutoMovieHumanoidBone } from "../skeleton/AutoMovieHumanoidBone";
import type { IAutoMovieMotionFrameTarget } from "./IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionHumanConversation } from "./IAutoMovieMotionHumanConversation";
import type {
  IAutoMovieMotionHumanEffectorHeld,
} from "./IAutoMovieMotionHumanEffectorHeld";
import type { IAutoMovieMotionHumanGaze } from "./IAutoMovieMotionHumanGaze";
import type { IAutoMovieMotionHumanPhases } from "./IAutoMovieMotionHumanPhases";
import type { IAutoMovieMotionHumanPosture } from "./IAutoMovieMotionHumanPosture";
import type { IAutoMovieMotionHumanVariation } from "./IAutoMovieMotionHumanVariation";
import type { IAutoMovieMotionPhases } from "./IAutoMovieMotionPhases";
import type { IAutoMovieMotionTarget } from "./IAutoMovieMotionTarget";

/**
 * Standing and turning the eyes, head and trunk to a target, either at once or,
 * when cued by something seen or heard, after a seeded reaction time: the
 * orienting response of a bystander.
 *
 * The feet stay planted where they are (the stand law places the body), and the
 * gaze goal is the eyes' lines on the target, recruited eyes, head and trunk in
 * that order; the target is tracked while the action lasts. Use the gaze layer
 * to look while doing something else; this action is for a gaze that is the
 * whole performance or that must turn the trunk.
 *
 * An uncued look at a target outside the 120 degree field the performer attends
 * ahead (60 degrees either side of the heading) is refused: nothing there could
 * have drawn the look, so the author declares the cue. A cue delays the shift
 * by the performer's simple reaction to it, a visual cue `seen` by sight and an
 * acoustic `signal` by hearing (the generic reaction bands of
 * `AutoMovieMotionHumanVariation.reaction`), and the head and the trunk follow
 * the eyes toward the unforeseen target.
 *
 * Events: `gazeOn`, when the eyes reach the target, and `settled`, when the
 * head and trunk end their turn.
 */
export namespace IAutoMovieMotionHumanLook {
  /**
   * Parameters of a look: the target, which segments may join, the cue that
   * drew the look and how long the action lasts.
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
     */
    duration?: number;
  }

  /**
   * A look at a frame target over a window of an act
   * (`AutoMovieMotionHumanLook.at`): the eyes' lines brought onto the target's
   * origin, the eyes, the head and the trunk recruited in that order as far as
   * `recruit` lets them.
   *
   * Each part turns in and back on its own time, the shift's measure at the
   * window's opening (`IMeasured`), unless `rise` or `fall` states one: then
   * the head and the trunk take the stated ramp, and the eyes the shorter of it
   * and their own. A `cue` starts the head and the trunk after the eyes. `peak`
   * scales the whole look.
   *
   * @template Instant The instants the phases name.
   */
  export interface IAt<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > extends IAutoMovieMotionPhases.IInfluence<Instant> {
    /** The act's phases, whose instants the window names. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /**
     * What is looked at: the target's origin, read by
     * `AutoMovieMotionHumanFrame.at`.
     */
    target: IAutoMovieMotionFrameTarget;

    /**
     * Which segments may join; `auto`, the eyes, the head and the trunk, when
     * absent.
     */
    recruit?: IAutoMovieMotionHumanGaze.Recruit;

    /**
     * What drew the look. `seen` or `signal` is a target that appeared where or
     * when the performer could not foresee, a movement caught at the edge of
     * sight or a sound: the eyes start at the window's opening and the head and
     * the trunk 0.0325 s later, inside the 25 to 40 ms by which the saccade
     * leads the head toward an unpredictable target (Zangemeister and Stark
     * 1982). Absent, the look is willed toward a place the performer knows, and
     * the head starts with the eyes, as it starts with or before them toward a
     * predictable target (Moschner and Zangemeister 1993).
     */
    cue?: "seen" | "signal";

    /**
     * `live` reads the target at every second, so the gaze pursues a moving
     * target; `frozen` reads it once, at the window's opening second. `live`
     * when absent.
     */
    track?: "frozen" | "live";

    /**
     * For a `live` target on another performer, how many seconds earlier its
     * pose is read: the looker's reaction delay. None when absent.
     */
    delay?: number;

    /**
     * The arms that hang free while the trunk turns, let out as a swinging arm
     * is so the turn does not carry them across the thighs, and never nearer
     * the body than in the quiet stance. Name only arms no other part holds;
     * none when absent.
     */
    hanging?: readonly AutoMovieHumanSide[];

    /**
     * The quiet eye of an aimed movement (a throw, a putt, a shot): the gaze
     * is on the target the performer's quiet-eye duration
     * (`AutoMovieMotionHumanVariation.anticipation`, longer for an elite,
     * Vickers 1996) before the movement opens, and held until its decisive
     * instant. The window then opens early enough and closes late enough for
     * both, within the act; as given when absent.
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
   * A head roll over a window of an act (`AutoMovieMotionHumanLook.tilt`): the
   * head tilted toward one shoulder and back, with no target to look at.
   *
   * @template Instant The instants the phases name.
   */
  export interface ITilt<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > extends IAutoMovieMotionPhases.IInfluence<Instant> {
    /** The act's phases, whose instants the window names. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /**
     * The roll at the influence's full weight, degrees of lateral flexion,
     * positive toward the performer's left shoulder. A number fixes the roll.
     * A range uses the performer's proficiency and that range's optional
     * seeded scatter, with `unit: "degrees"`.
     */
    roll: number | IAutoMovieMotionHumanVariation.IRange;
  }

  /**
   * An axis pointed at a target over a window of an act
   * (`AutoMovieMotionHumanLook.aim`): a bone's axis (a pointing finger, the
   * head's line) or a held prop's (a torch's beam, a muzzle) turned onto the
   * target by the chain of joints from `root` to the bone that carries it,
   * each within its range.
   *
   * @template Instant The instants the phases name.
   */
  export interface IAim<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > extends IAutoMovieMotionPhases.IInfluence<Instant> {
    /** The act's phases, whose instants the window names. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /**
     * What carries the axis: one of the performer's bones, or a prop a hand
     * holds as the act begins (one of its sites, or its origin), carried by
     * that hand.
     */
    effector: IAutoMovieMotionHumanLook.IBone | IAutoMovieMotionHumanEffectorHeld;

    /**
     * The aimed axis, a unit vector in the effector's frame: the bone's rest
     * frame, or the held site's frame (+Y out of the site).
     */
    axis: IAutoMovieVector3;

    /**
     * The chain's root: the first joint that turns. It is the carrying bone
     * or one of its ancestors (`rightUpperArm` for a pointing arm, `neck` for
     * the head's line, `rightHand` for a wrist alone).
     */
    root: AutoMovieHumanoidBone;

    /**
     * What is aimed at: the target's origin, read by
     * `AutoMovieMotionHumanFrame.at`.
     */
    target: IAutoMovieMotionFrameTarget;

    /**
     * `live` reads the target at every second, so the axis follows a moving
     * target; `frozen` reads it once, at the window's opening second. `live`
     * when absent.
     */
    track?: "frozen" | "live";

    /**
     * For a `live` target on another performer, how many seconds earlier its
     * pose is read: the aimer's reaction delay. None when absent.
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

  /** What `AutoMovieMotionHumanLook.measure` reads a gaze shift on. */
  export interface IMeasure {
    /**
     * What is looked at: the target's origin, read by
     * `AutoMovieMotionHumanFrame.at`.
     */
    target: IAutoMovieMotionFrameTarget;

    /**
     * Which segments may join; `auto`, the eyes, the head and the trunk, when
     * absent.
     */
    recruit?: IAutoMovieMotionHumanGaze.Recruit;

    /**
     * What drew the look, as `IAt.cue`: with a cue, the head's and the trunk's
     * turn times count from the eyes' start, so they include the lag by which
     * the head and the trunk follow the eyes. A willed look when absent.
     */
    cue?: "seen" | "signal";

    /** Seconds since the action's start at which the shift is read. */
    seconds: number;

    /**
     * The posture the shift starts from; the posture the action is entered in
     * when absent.
     */
    posture?: IAutoMovieMotionHumanPosture;
  }

  /**
   * A gaze shift's direction and its parts' turn times
   * (`AutoMovieMotionHumanLook.measure`).
   *
   * The direction is the target's from the eyes' midpoint in the hips' frame.
   * The eyes take a saccade of the amplitude, no larger than twice their share
   * before the head joins, on the main sequence: 2.2 ms per degree plus 21 ms
   * (Bahill, Clark and Stark 1975; Freedman and Sparks 1997 for the eyes'
   * saturation). The head and the trunk each take 0.15 s plus 0.004 s per
   * degree of their own share of the shift (provisional; head turns are slower
   * than saccades and lengthen with amplitude, Zangemeister and Stark 1981).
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

  /** A conversation's glances to plan (`AutoMovieMotionHumanLook.glances`). */
  export interface IGlances {
    /** The participant whose gaze is planned. */
    subject: string;

    /** The speaking turns, in time order, film seconds. */
    turns: readonly IAutoMovieMotionHumanConversation.ITurn[];

    /**
     * The subject the participant looks at during each turn, by the turn's
     * index in `turns`; as many as the turns.
     */
    partners: readonly string[];

    /**
     * The seed of the dwell and direction draws, an integer. The same seed
     * gives the same glances.
     */
    seed: number;

    /** The participant's eye height, metres, the height a look away turns from. */
    eyes: number;

    /**
     * Whether each turn's last glance ends at the turn's end, releasing the
     * gaze; it holds past the turn when absent.
     */
    release?: boolean;
  }

  /** Gaze layers and the window `AutoMovieMotionHumanLook.share` measures. */
  export interface IShare {
    /** The gaze layers, in time order. */
    layers: readonly IAutoMovieMotionHumanGaze.ILayer[];

    /** The window's start, film seconds. */
    from: number;

    /** The window's end, film seconds, after `from`. */
    to: number;
  }
}
