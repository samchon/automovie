import type { AutoMovieHumanoidRegion } from "../skeleton/AutoMovieHumanoidRegion";
import type { IAutoMovieMotionHumanArmAngles } from "./IAutoMovieMotionHumanArmAngles";
import type { IAutoMovieMotionHumanArmPlanned } from "./IAutoMovieMotionHumanArmPlanned";
import type { IAutoMovieMotionHumanActionPlan } from "./IAutoMovieMotionHumanActionPlan";
import type { IAutoMovieQuaternion } from "../geometry/IAutoMovieQuaternion";
import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type { AutoMovieHumanSide } from "../human/AutoMovieHumanSide";
import type { IAutoMovieMotionContactFreedom } from "./IAutoMovieMotionContactFreedom";
import type { IAutoMovieMotionFrameTarget } from "./IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionGoal } from "./IAutoMovieMotionGoal";
import type { IAutoMovieMotionHumanArmCarry } from "./IAutoMovieMotionHumanArmCarry";
import type { IAutoMovieMotionHumanBend } from "./IAutoMovieMotionHumanBend";
import type { IAutoMovieMotionHumanClearance } from "./IAutoMovieMotionHumanClearance";
import type { IAutoMovieMotionHumanClearanceOwn } from "./IAutoMovieMotionHumanClearanceOwn";
import type { IAutoMovieMotionHumanDefault } from "./IAutoMovieMotionHumanDefault";
import type { IAutoMovieMotionHumanEffector } from "./IAutoMovieMotionHumanEffector";
import type { IAutoMovieMotionHumanEffectorGoal } from "./IAutoMovieMotionHumanEffectorGoal";
import type { IAutoMovieMotionHumanHand } from "./IAutoMovieMotionHumanHand";
import type { IAutoMovieMotionHumanPhases } from "./IAutoMovieMotionHumanPhases";
import type { IAutoMovieMotionHumanPosture } from "./IAutoMovieMotionHumanPosture";
import type { IAutoMovieMotionHumanRepeat } from "./IAutoMovieMotionHumanRepeat";
import type { IAutoMovieMotionHumanTrace } from "./IAutoMovieMotionHumanTrace";

/**
 * Whether a limb can put its end on a point, and what happens when it cannot.
 *
 * An arm's end is its wrist and its root the shoulder joint; a leg's end is its
 * ankle and its root the hip joint. The end reaches every point no farther from
 * the root than the limb's two segments laid straight (the upper arm and the
 * forearm, the thigh and the shank). A goal beyond that leaves the inverse
 * kinematics with a straight limb that stops short, so a law decides beforehand
 * by one of three policies:
 *
 * - `refuse`: the action is not planned, and the error states the limb, the goal
 *   and the shortfall in millimetres; the choice for a contact that must be met
 *   (a handshake, a grasp, a strike on a person).
 * - `lean`: the trunk tips forward about the hips by the smallest pitch that
 *   brings the shoulder within reach, up to {@link LEAN_LIMIT}; the choice for a
 *   reach a person would bend into (a table, an offered object). It refuses
 *   when that limit is not enough, and for a leg, which has no lean.
 * - `clamp`: the goal moves along its line from the root onto the sphere of the
 *   limb's reach; the choice for a goal with no contact (a point in the air, a
 *   gesture, a drill without a target).
 */
export namespace IAutoMovieMotionHumanReach {
  /**
   * How a body is recruited when a goal lies beyond the limb, tried in order
   * (`lower`: stoop or squat; `lean`: the trunk; `turn`: the trunk about the
   * vertical; `step`: one adjustment step). The same union as the defaults key
   * `reach.recourse`.
   */
  export type Recourse = IAutoMovieMotionHumanDefault.Recourse;

  /**
   * The elbow's or knee's bend: a named preset, a pole the joint bends toward,
   * or a rule that places the elbow for the hand goal.
   */
  export type Elbow = IPreset | IPole | IStrain | ILevel | IForearmLevel;

  /**
   * The elbow at the place of least joint strain among those the ranges of
   * motion and the trunk allow (`AutoMovieMotionHumanBend.solve`: each joint's
   * excursion from the hanging arm, squared over half its range).
   */
  export interface IStrain {
    type: "strain";
  }

  /**
   * The elbow on the circle the wrist leaves it at the height nearest the
   * shoulder's, the upper arm held level, as a salute, a toast and a shading
   * hand hold it (`AutoMovieMotionHumanBend.level`).
   */
  export interface ILevel {
    type: "level";
  }

  /**
   * The elbow at the height nearest the wrist's, the forearm held level and the
   * elbow out to the arm's side, as a sculler draws the handles past the trunk
   * (Nolte, Rowing Faster, 2nd ed., 2011;
   * `AutoMovieMotionHumanBend.forearmLevel`).
   */
  export interface IForearmLevel {
    type: "forearmLevel";
  }

  /** A named bend preset (`IAutoMovieMotionHumanBend.Arm`). */
  export interface IPreset {
    type: "preset";
    /** The preset. */
    preset: IAutoMovieMotionHumanBend.Arm;
  }

  /** A pole the middle joint bends toward, read live (Godot's pole node). */
  export interface IPole {
    type: "pole";
    /** The pole's frame; its origin is the point bent toward. */
    target: IAutoMovieMotionFrameTarget;
  }

  /**
   * One stage of a limb's trajectory: a goal held, a stroke repeated, or a path
   * traced.
   */
  export type Stage<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > = IGoalStage<Instant> | IStrokeStage<Instant> | ITraceStage<Instant>;

  /** A goal reached at an instant and held until another. */
  export interface IGoalStage<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    type: "goal";
    /** The goal. */
    goal: IAutoMovieMotionHumanEffectorGoal;
    /** The instant the goal is reached. */
    at: Instant;
    /** The instant the limb leaves it; the next stage's opening when absent. */
    until?: Instant;
    /**
     * Whether the goal is a touch met exactly at `at`: one shared contact two
     * hands meet (a low five, a high five, a fist bump), or a ball the hand
     * pushes off. The arm planner meets the site to the touch's precision at
     * that instant (`IAutoMovieHumanLimbGoal.touch`, the defaults key
     * `contact.touch`) or refuses it, and the goal draws no endpoint scatter.
     * Met within the site's region, its endpoint scattered by skill, when
     * absent.
     */
    touch?: true;
  }

  /** A stroke repeated between two instants, joined to the stages around it. */
  export interface IStrokeStage<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    type: "stroke";
    /** The stroke. */
    stroke: IAutoMovieMotionHumanRepeat.IStroke;
    /** The point that strokes; the preceding goal stage's effector when absent. */
    effector?: IAutoMovieMotionHumanEffector;
    /** How many cycles. */
    count: number;
    /** The instant the first cycle starts. */
    at: Instant;
    /** The instant the last cycle ends. */
    until: Instant;
    /** A prefix naming each cycle's decisive point; no events when absent. */
    events?: string;
    /**
     * The amplitude's shape over the cycles: `sine2` scales cycle n by sin²(π(n
     *
     * - ½)/count); `flat` when absent.
     */
    envelope?: "flat" | "sine2";
  }

  /** A path traced between two instants, joined to the stages around it. */
  export interface ITraceStage<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    type: "trace";
    /** The path. */
    path: IAutoMovieMotionHumanTrace.IPath;
    /**
     * The point that traces; the preceding goal stage's effector when absent (a
     * fingertip, a held baton's tip).
     */
    effector?: IAutoMovieMotionHumanEffector;
    /** The frame in which the path is laid out. */
    frame: IAutoMovieMotionFrameTarget;
    /**
     * How the effector faces the frame, as for a goal. `contact` opposes their
     * normals. `frame` makes them coincide. If the stage inherits the preceding
     * goal's effector, it also inherits that goal's alignment; otherwise it
     * defaults to `frame`.
     */
    align?: IAutoMovieMotionHumanEffectorGoal["align"];
    /** The contact held while tracing; none for free space. */
    contact?: IAutoMovieMotionContactFreedom;
    /** The instant the trace starts. */
    at: Instant;
    /** The instant it ends. */
    until: Instant;
  }

  /**
   * An arm moved through its stages as one trajectory.
   *
   * @template Instant The instants the phases name.
   */
  export interface IArm<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;
    /** The arm. */
    side: AutoMovieHumanSide;
    /** The stages in clock order; at least one. */
    stages: readonly Stage<Instant>[];
    /**
     * The instant the arm leaves the entry posture; the action's start when
     * absent.
     */
    from?: Instant;
    /**
     * The instant the arm is back at rest; it stays at the last stage when
     * absent.
     */
    back?: Instant;
    /** The elbow's bend; the side the entry pose bends to when absent. */
    elbow?: Elbow;
    /** The recruitment ladder; the defaults key `reach.recourse` when absent. */
    recourse?: readonly Recourse[];
    /**
     * The instant the recruited body is back on its base; it stays recruited
     * when absent.
     */
    upright?: Instant;
    /** The hand shape held along the trajectory; relaxed when absent. */
    shape?: IAutoMovieMotionHumanHand.Shape;
    /**
     * What the arm is kept clear of along its whole trajectory, beyond its own
     * trunk, which the planner always clears; nothing more when absent.
     */
    keep?: IKeep;
    /**
     * The arm's segments that lie on another bone of the performer over the
     * hold, where the touch is the pose rather than a collision: crossed arms'
     * forearm over the other forearm (`{ part: "lowerArm", on: "leftLowerArm"
     * }`), a self-hug's forearm across the chest. The arm keeps clear of every
     * other bone. None when absent.
     */
    rests?: readonly IAutoMovieMotionHumanArmCarry.ICarryRest[];
    /**
     * The posture beneath the arm at an action second, seconds since the
     * action's start: the act's base as the law builds it before its parts
     * (`AutoMovieMotionHumanBase.stand`'s plan, a walk's), read at each goal's
     * arrival. The recourse ladder judges reach on it, so it reads the same
     * posture as the reach check at prepare, which a quiet stand's sway or a
     * walk moves away from the entry. The entry posture when absent.
     */
    beneath?: (seconds: number) => IAutoMovieMotionHumanPosture;
    /**
     * An elbow or forearm held on its goal while the hand meets its stages,
     * as an arm-wrestler's elbow stays planted on the table: the trunk leans
     * by the least hinge that keeps the shoulder an upper arm from the braced
     * elbow. None when absent.
     */
    brace?: IBrace<Instant>;
  }

  /**
   * An elbow or forearm held on a goal over a window while its hand reaches
   * (`IArm.brace`).
   *
   * @template Instant The instants the phases name.
   */
  export interface IBrace<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The braced effector, an elbow or a forearm, and its goal. */
    goal: IAutoMovieMotionHumanEffectorGoal;
    /** The brace starts. */
    from: Instant;
    /** The brace ends. */
    until: Instant;
  }

  /**
   * What an arm keeps clear of along its trajectory (a partner kept at arm's
   * length, a hot stove, a wall): the planner lays the subjects on every goal
   * it plans for the arm and refuses a trajectory that cuts into them, so the arm
   * goes around rather than through.
   */
  export interface IKeep {
    /**
     * The subjects, read where the performance places them at each second:
     * another performer, any placed entity with colliders, or the scene's
     * obstacles. Not the performer's own body, which the planner clears
     * already.
     */
    subjects: readonly Exclude<
      IAutoMovieMotionHumanClearance.ISubject,
      IAutoMovieMotionHumanClearanceOwn
    >[];
    /**
     * Metres the arm keeps beyond the planner's own gap from the subjects; the
     * planner's gap alone when absent.
     */
    clearance?: number;
  }

  /**
   * A leg moved through its stages (a kick, a step onto a rung, a knee to a
   * pad).
   *
   * @template Instant The instants the phases name.
   */
  export interface ILeg<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;
    /** The leg. */
    side: AutoMovieHumanSide;
    /** The stages in clock order; at least one. */
    stages: readonly Stage<Instant>[];
    /**
     * The instant the leg leaves the entry posture; the action's start when
     * absent.
     */
    from?: Instant;
    /** The instant the leg is back; it stays at the last stage when absent. */
    back?: Instant;
    /** The knee's bend; the side the entry pose bends to when absent. */
    knee?: Elbow;
    /**
     * The root moves level toward the goal, the standing leg keeping its
     * plant and the trunk upright, by the least shift that brings the leg's
     * effector onto its goal; false when absent.
     */
    shift?: boolean;
  }

  /**
   * A strike at speed: a goal met with a boundary velocity and followed
   * through.
   *
   * @template Instant The instants the phases name.
   */
  export interface IStrike<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;
    /** The striking limb. */
    limb: Limb;
    /** Its side. */
    side: AutoMovieHumanSide;
    /** The goal struck. */
    goal: IAutoMovieMotionHumanEffectorGoal;
    /**
     * What sets the speed at contact: a stated speed, or a released prop's
     * launch.
     */
    drive: Drive;
    /**
     * The contact speed as a share of the strike's peak speed, in (0, 1]: a
     * measured strike lands past its peak (0.78 for a lead straight punch, the
     * defaults key `strike.impactSpeed.arm`; 0.55 for a roundhouse kick,
     * `strike.impactSpeed.leg`). The
     * effector then runs one minimum-jerk unit peaking at `speed / impact`
     * before `at` and meeting the contact where its speed has fallen to that
     * share. When absent, the speed peaks at the contact.
     */
    impact?: number;
    /**
     * The direction through the contact, a unit vector in the goal's target
     * frame.
     */
    through: IAutoMovieVector3;
    /** How far the effector follows through past the contact, metres. */
    follow: number;
    /**
     * The elbow's or knee's bend at the contact (a straight punch landing
     * nearly extended, a hook near a right angle); when absent, the bend the
     * limb has at `from`: the middle joint bends toward where the posture so
     * far holds it.
     */
    bend?: Elbow;
    /**
     * The hand's (or foot's) attitude and the elbow's (or knee's) bend at the
     * wind-up, from which the strike's chain stages them toward the contact's;
     * both keep the contact's when absent.
     */
    windup?: IWindup;
    /** The instant the strike starts. */
    from: Instant;
    /** The instant of contact. */
    at: Instant;
    /** The instant the limb is back. */
    to: Instant;
  }

  /** A strike's limb at its wind-up. */
  export interface IWindup {
    /**
     * The hand's (or foot's) world rotation from its rest at the wind-up, the
     * frame a goal's turn is in; the contact's attitude when absent.
     */
    rotation?: IAutoMovieQuaternion;
    /** The elbow's (or knee's) bend at the wind-up; the contact's when absent. */
    bend?: Elbow;
  }

  /** What sets a strike's speed at contact. */
  export type Drive = ISpeed | IRelease;

  /** A stated speed at contact. */
  export interface ISpeed {
    type: "speed";
    /** The speed at contact, metres per second; positive. */
    speed: number;
  }

  /**
   * A prop released at the contact (a throw, a pass): the speed at contact is
   * the magnitude of that prop's launch velocity at the contact instant.
   */
  export interface IRelease {
    type: "release";
    /** The released prop. */
    prop: string;
  }

  /**
   * A reach redirected to a new target at an instant.
   *
   * @template Instant The instants the phases name.
   */
  export interface IRedirect<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;
    /** The limb. */
    limb: Limb;
    /** Its side. */
    side: AutoMovieHumanSide;
    /** The new target. */
    target: IAutoMovieMotionFrameTarget;
    /** The instant the correction starts. */
    at: Instant;
    /**
     * The correction's duration, seconds; the aimed time over the change when
     * absent.
     */
    time?: number;
  }

  /** What to measure: a limb's reach to a target at a second. */
  export interface IMeasure {
    /** The limb. */
    limb: Limb;
    /** Its side. */
    side: AutoMovieHumanSide;
    /** The target. */
    target: IAutoMovieMotionFrameTarget;
    /** The second, since the action's start. */
    seconds: number;
    /**
     * The effector whose travel is measured; the hand's palm (or the foot's
     * sole) when absent.
     */
    effector?: IAutoMovieMotionHumanEffector;
    /** The margin judged; the defaults key `reach.margin` when absent. */
    margin?: IAutoMovieMotionGoal.Margin;
    /**
     * The posture beneath the limb at an action second, as `IArm.beneath`: a
     * body a walk or a run carries is measured from where it is then. The
     * entry posture when absent, or the carrier's under an overlay.
     */
    beneath?: (seconds: number) => IAutoMovieMotionHumanPosture;
  }

  /** A target's distance from a limb's reach, before any posing. */
  export interface IMeasured {
    /** The distance from the shoulder or hip to the target, metres. */
    distance: number;
    /** The limb's reach within its margin, metres. */
    reach: number;
    /** `reach - distance`, metres; negative beyond reach. */
    slack: number;
    /**
     * The trunk lean that would close a negative slack, degrees; 0 within
     * reach.
     */
    lean: number;
    /**
     * The step that would close it, metres; 0 within reach or when a lean
     * suffices.
     */
    step: number;

    /**
     * The effector's straight-line travel from where the entry posture holds it
     * to the target, metres: the reach of an aimed approach.
     */
    travel: number;
  }

  /**
   * Both arms moved through their stages together, where one arm's goal may lie
   * on the other arm (crossed arms, a hand on the other elbow).
   *
   * @template Instant The instants the phases name.
   */
  export interface IBoth<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The left arm; its `side` must be `left`. */
    left: IArm<Instant>;
    /** The right arm; its `side` must be `right`. */
    right: IArm<Instant>;
  }

  /** What to choose a hand for: a hand goal at a second. */
  export interface ISide {
    /** The goal; its effector's surface is kept, its side is the one chosen. */
    goal: IAutoMovieMotionHumanEffectorGoal;
    /**
     * The second the target is read at, since the action's start; 0 when
     * absent.
     */
    seconds?: number;
  }

  /** What a law does with a goal out of reach; the namespace states each. */
  export type Policy = (readonly ["refuse", "lean", "clamp"])[number];

  /** A limb that reaches. */
  export type Limb = (readonly [
    "leftArm",
    "rightArm",
    "leftLeg",
    "rightLeg",
  ])[number];

  /** A limb's reach toward one point. */
  export interface ICheck {
    /** The limb's root joint (the shoulder or the hip), world metres. */
    root: IAutoMovieVector3;

    /** The length of the limb's two segments laid straight, metres. */
    length: number;

    /** The distance from the root to the point, metres. */
    distance: number;

    /** How far the point is beyond reach, metres; 0 when it is within reach. */
    shortfall: number;
  }

  /** A goal made reachable. */
  export interface IFit {
    /** The posture, tipped forward when the policy leaned. */
    posture: IAutoMovieMotionHumanPosture;

    /** The limb's end point, moved when the policy clamped; world metres. */
    point: IAutoMovieVector3;
  }
  /**
   * A law's arm goal traced as one admitted trajectory (`trajectory`).
   */
  export interface ITracedGoal {
    /**
     * The law's plan, whose posture writes the arm's goal at every second the
     * trajectory reads.
     */
    plan: IAutoMovieMotionHumanActionPlan;

    /** The arm. */
    side: AutoMovieHumanSide;

    /**
     * The trajectory's instants, seconds since the plan's start: the arm leaves
     * its rest at `start`, holds the goal from `ready` to `relax`, and is back
     * at rest, or still on the goal, at `end`.
     */
    span: IAutoMovieMotionHumanArmPlanned.ISpan;

    /**
     * The arm's angles the trajectory leaves from; the arm as the action is
     * entered when absent.
     */
    rest?: IAutoMovieMotionHumanArmAngles.IAngles;

    /**
     * Later trajectories of the same arm, in order, each leaving from where the one
     * before ends; none when absent.
     */
    transports?: readonly IAutoMovieMotionHumanArmPlanned.ISpan[];

    /**
     * What the arm does after its span: the plan's goal again (`goal`), or
     * the angles its trajectory ended with (`angles`); `goal` when absent.
     */
    after?: "goal" | "angles";
  }

  /** `meet`'s inputs. */
  export interface IMeet<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** The act's instants. */
    at: IMeetAt<Instant>;

    /** Where the hands meet, in front of the body. */
    site: IAutoMovieMotionFrameTarget;

    /** How the hands meet. */
    contact: "palms" | "fingertips" | "clasp";
  }

  /** `meet`'s instants. */
  export interface IMeetAt<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The hands meet. */
    contact: Instant;

    /** The hands part; held to the end when absent. */
    release?: Instant;
  }

  /** `face`'s inputs. */
  export interface IFace<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** The hand arrives. */
    at: Instant;

    /** The hand. */
    side: AutoMovieHumanSide;

    /** The face region, or the held prop's site brought to it. */
    region: AutoMovieHumanoidRegion;

    /** What the hand does there. */
    contact: "touch" | "cover" | "wipe" | "drink" | "phone";

    /** A prop the hand holds and brings to the region; none when absent. */
    prop?: string;
  }

  /** `thread`'s inputs. */
  export interface IThread<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** The act's instants. */
    at: IThreadAt<Instant>;

    /** The threading limb. */
    limb: "leftArm" | "rightArm" | "leftLeg" | "rightLeg";

    /** The garment's subject. */
    garment: string;

    /** The opening's site on the garment. */
    opening: string;

    /** The hand holding the opening and its grip site; none when absent. */
    held?: IThreadHold;
  }

  /** `thread`'s instants. */
  export interface IThreadAt<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The limb's end enters the opening. */
    opening: Instant;

    /** The limb is through. */
    clear: Instant;
  }

  /** The hand that holds a threaded opening. */
  export interface IThreadHold {
    /** The holding hand. */
    hand: AutoMovieHumanSide;

    /** The site it grips. */
    site: string;
  }

  /** `overHead`'s inputs. */
  export interface IOverHead<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** The act's instants. */
    at: IOverHeadAt<Instant>;

    /** The worn prop's subject. */
    prop: string;

    /** The prop's site that sits on the head. */
    wear: string;

    /** The performer whose head takes the prop; the actor when absent. */
    partner?: string;
  }

  /** `overHead`'s instants. */
  export interface IOverHeadAt<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The prop is lifted above the head. */
    lifted: Instant;

    /** The prop sits on its wear site. */
    placed: Instant;

    /** The hands let go. */
    release: Instant;
  }

  /** `wrap`'s inputs. */
  export interface IWrap<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** The arms are round the partner. */
    at: Instant;

    /** The arms let go; held to the end when absent. */
    until?: Instant;

    /** The wrapping arms. */
    sides: readonly AutoMovieHumanSide[];

    /** The partner's subject. */
    partner: string;

    /** Metres each arm keeps off the partner's trunk; the skin's give when absent. */
    clearance?: number;
  }

  /** `point`'s inputs. */
  export interface IPoint<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** The act's instants. */
    at: IPointAt<Instant>;

    /** The pointing hand. */
    side: AutoMovieHumanSide;

    /** What is pointed at. */
    target: IAutoMovieMotionFrameTarget;
  }

  /** `point`'s instants. */
  export interface IPointAt<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The finger is on the target's line. */
    point: Instant;

    /** The arm is relaxed again; held to the end when absent. */
    relax?: Instant;
  }

}
