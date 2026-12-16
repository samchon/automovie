import type { IAutoMovieRigidTransform } from "../../../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";
import type { AutoMovieHumanSide } from "../../../human/anatomy/AutoMovieHumanSide";
import type { AutoMovieHumanoidBone } from "../../../skeleton/AutoMovieHumanoidBone";
import type { AutoMovieMotionHumanChannel } from "../performance/AutoMovieMotionHumanChannel";
import type { IAutoMovieMotionFrameTarget } from "../../frame/IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionHumanBase } from "../authoring/IAutoMovieMotionHumanBase";
import type {
  IAutoMovieMotionHumanEffectorFoot,
} from "../templates/interaction/IAutoMovieMotionHumanEffectorFoot";
import type {
  IAutoMovieMotionHumanEffectorHand,
} from "../templates/interaction/IAutoMovieMotionHumanEffectorHand";
import type {
  IAutoMovieMotionHumanEffectorKnee,
} from "../templates/interaction/IAutoMovieMotionHumanEffectorKnee";
import type { IAutoMovieMotionHumanFitGoals } from "../templates/interaction/IAutoMovieMotionHumanFitGoals";
import type { IAutoMovieMotionHumanHand } from "../hand/IAutoMovieMotionHumanHand";
import type { IAutoMovieMotionHumanPhases } from "../timing/IAutoMovieMotionHumanPhases";
import type { IAutoMovieMotionHumanPosture } from "./IAutoMovieMotionHumanPosture";
import type { IAutoMovieMotionHumanVariation } from "../authoring/IAutoMovieMotionHumanVariation";
import type { IAutoMovieMotionPhases } from "../../schedule/IAutoMovieMotionPhases";

/**
 * Pose commands: whole-body key postures on the act's clock, angles added over the
 * posture before them, and the root's keyed rigid placement.
 *
 * The phases name each key or window. Keyed channels pass through their
 * values at those instants with a continuous rate and stop at marked keys.
 */
export namespace IAutoMovieMotionHumanPose {
  /**
   * One whole-body key: the posture held at an instant.
   *
   * @template Instant The instants the phases name.
   */
  export interface IKey<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The instant the posture is held at. */
    time: Instant;

    /**
     * The posture: its root, heading, tips, joints and limb goals, in the world. A
     * limb goal stands still: each limb either holds the same goal in every key or
     * none.
     */
    posture: IAutoMovieMotionHumanPosture;

    /** Stop the keyed channels here. The first and last keys always stop. */
    stop?: boolean;

    /**
     * The attitude as a lying heading and turn, in place of the posture's yaw, pitch
     * and roll: the path then moves the heading and the turn, so the body rolls about
     * its own long axis however far it turns, never through the tips' singular chart at
     * a quarter turn of pitch. Either every key gives it or none does. Absent: the
     * posture's own yaw, pitch and roll.
     */
    lying?: ILying;
  }

  /**
   * Key postures of an act, in clock order.
   *
   * @template Instant The instants the phases name.
   */
  export interface IKeys<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases, whose instants the keys name. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /**
     * The keys, at least two, in increasing time. Repeat a posture at two
     * different instants to hold it between them.
     *
     * @minItems 2
     */
    keys: readonly IKey<Instant>[];

    /**
     * The channels the keys write, which the part claims exclusively over its window;
     * every channel when absent. Name fewer to let other parts drive the rest, such as
     * the arms over a keyed trunk.
     */
    channels?: readonly AutoMovieMotionHumanChannel[];

    /**
     * The level surface the keys rest on: each written posture is moved along +Y so
     * that its lowest collider lies at the height of the surface frame's origin, read
     * at that second. A floor is the `surface` under the body, a bed or a table a
     * prop's site. None when absent: the keys' root heights are written as stated.
     */
    support?: IAutoMovieMotionFrameTarget;

    /**
     * The bone the keys place: each key's root X and Z are this bone's horizontal place
     * instead of the root's, and each written posture's root moves in X and Z so the
     * bone stands on the keys' path, as a body rolling about its long axis keeps its
     * pelvis over one spot or carries it along the floor. None when absent: the keys
     * place the root.
     */
    pivot?: AutoMovieHumanoidBone;
  }

  /** A sequence of exercise shapes with optional bearing contacts and a held load. */
  export interface IExercise<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The action clock that names each exercise key and contact boundary. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /**
     * The shapes in increasing time. A shape's yaw is relative to entry and
     * its lift is a fraction of stature. With support these are fit preferences.
     * Without support, give at least two keys. Their positions use the entry root.
     */
    keys: readonly IAutoMovieMotionHumanBase.ISupportKey<Instant>[];

    /** Bearing contacts over the action, with its balance and ending base. */
    support?: IExerciseSupport<Instant>;

    /** A prop already in hand that stays in that grip across the action. */
    load?: IExerciseLoad;
  }

  /** The support fit and contact windows of an exercise. */
  export type IExerciseSupport<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > = Pick<
    IAutoMovieMotionHumanBase.ISupport<Instant>,
    "contacts" | "balance" | "ends"
  >;

  /** One prop carried in its existing hand-relative frame. */
  export interface IExerciseLoad {
    /** The subject of the prop already held at entry. */
    prop: string;

    /** The holding hand, `right` when omitted. */
    hand?: AutoMovieHumanSide;
  }

  /**
   * A lying body's attitude: its heading and its turn about its own long axis.
   *
   * The supine body lies with the head toward the heading's back and the chest up;
   * the turn rolls it about its long axis from there.
   */
  export interface ILying {
    /** The supine heading, degrees about +Y: the head toward its back. */
    yaw: number;

    /**
     * The turn about the long axis, degrees: 0 on the back, 90 on the left side, 180 or
     * -180 face down, -90 on the right side; a roll keeps adding turns.
     */
    turn: number;
  }

  /**
   * A posture rested on a level support.
   */
  export interface IRest {
    /**
     * The posture, in the world: its joints and attitude decide what touches; its X
     * and Z place it, and its root height and limb goals are ignored.
     */
    posture: IAutoMovieMotionHumanPosture;

    /**
     * The level surface it rests on, read at the action's start: the `surface` under
     * the body for a floor, a prop's site for a bed or a table.
     */
    support: IAutoMovieMotionFrameTarget;
  }

  /**
   * Angles added over the posture before them through a window: a startle's neck
   * flexion, a fist's curl, a stage's clinical angles over a fall.
   *
   * @template Instant The instants the phases name.
   */
  export interface IAdd<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > extends IAutoMovieMotionPhases.IInfluence<Instant> {
    /** The act's phases, whose instants the window names. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /**
     * The clinical angles added at the influence's full weight, degrees by bone, each
     * bone's `[flexion, abduction, twist]`; an angle that differs with skill is a range
     * read at the performer's skill with their style and the instance's scatter.
     */
    angles: IAutoMovieMotionHumanPose.Angles;
  }

  /**
   * Clinical `[flexion, abduction, twist]` degrees by bone, each angle a number or a
   * skill range in degrees.
   */
  export type Angles = Partial<
    Record<AutoMovieHumanoidBone, readonly [Angle, Angle, Angle]>
  >;

  /** One clinical angle: degrees, or a skill range in degrees (`unit: "degrees"`). */
  export type Angle = number | IAutoMovieMotionHumanVariation.IRange;

  /**
   * One key of the root's rigid placement.
   *
   * @template Instant The instants the phases name.
   */
  export interface IRootKey<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The instant the placement is held at. */
    time: Instant;

    /**
     * The root's placement in the command's frame: the rig origin's position, metres,
     * and the whole body's attitude.
     */
    root: IAutoMovieRigidTransform;

    /**
     * The rig origin's velocity at the key, metres per second in the command's frame:
     * the path's tangent arriving at the key and leaving it, such as a push that leaves
     * a body coasting or a contact made at speed. Absent, the path rests at the first
     * and the last key and passes the others on their neighbours' slopes.
     */
    velocity?: IAutoMovieVector3;

    /**
     * The velocity leaving the key where an impact or a push changes it, metres per
     * second in the command's frame; `velocity` is then the one arriving. Absent, the
     * path leaves at `velocity`.
     */
    after?: IAutoMovieVector3;
  }

  /**
   * The root's keyed rigid placement over an act, keeping no plant: a body falling,
   * tipping or carried off its feet. A ballistic arc is planned by the flight law instead.
   *
   * @template Instant The instants the phases name.
   */
  export interface IRoot<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases, whose instants the keys name. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /**
     * The keys, at least two, their instants rising.
     *
     * @minItems 2
     */
    keys: readonly IRootKey<Instant>[];

    /**
     * The frame the keys are in: `entry`, the root's placement as the act was entered,
     * so a fall reads the same from any start; `world`, the world. `entry` when absent.
     */
    frame?: "entry" | "world";
  }

  /**
   * A static whole-body posture fitted to supports and measured relations: a
   * sprinter's set on the blocks, a four-point stance, a brace against a wall.
   *
   * Every hold is met exactly, every included angle at its drawn value and the centre
   * of mass at its drawn distance behind a frame, all in one solve over the whole body
   * within its joint ranges.
   */
  export interface IFit {
    /**
     * The supports, at least one: each a hand, a foot or a knee on a target frame whose
     * origin is the contact point and whose +Y is the surface's outward normal. A foot
     * lays its sole along the frame and takes its heading (+Z); a hand lays its surface
     * on the frame, facing into it.
     *
     * @minItems 1
     */
    holds: readonly IAutoMovieMotionHumanPose.IFitHold[];

    /**
     * Included angles between body landmarks, each fitted exactly at a value drawn from
     * its measured range: a knee's opening, the thigh against the trunk. None when
     * absent.
     */
    angles?: readonly IAutoMovieMotionHumanPose.IFitAngle[];

    /**
     * The centre of mass placed a drawn distance behind a frame's origin, along the
     * frame's -Z on the floor: a sprinter's weight behind the line. Free when absent.
     */
    centre?: IAutoMovieMotionHumanPose.IFitCentre;

    /**
     * The posture the fit starts from, near the one wanted, such as the nearest posture
     * over the same holds; the entry posture when absent. Its limb goals are ignored.
     */
    seed?: IAutoMovieMotionHumanPosture;

    /**
     * The shape each hand keeps through the fit, such as `bridge` for a hand on its
     * thumb and index pads; the seed's own fingers when absent.
     */
    hands?: Partial<Record<"left" | "right", IAutoMovieMotionHumanHand.Shape>>;
  }

  /**
   * One support of a fit. The `kind`, `step` and `friction` settings carry through
   * when you pass these holds to the base's hang.
   */
  export interface IFitHold extends Omit<
    IAutoMovieMotionHumanBase.IHold,
    "effector"
  > {
    /** The hand, foot or knee whose contact point the solver places. */
    effector:
      | IAutoMovieMotionHumanEffectorHand
      | IAutoMovieMotionHumanEffectorFoot
      | IAutoMovieMotionHumanEffectorKnee;

    /**
     * The hold frame's axes the contact may slide along, such as `["z"]` for a foot
     * set on a rail whose place along it the fit decides; pinned on every axis when
     * absent.
     */
    slide?: readonly ("x" | "y" | "z")[];
  }

  /** An included angle of a fit, fitted exactly at a drawn value. */
  export interface IFitAngle {
    /**
     * The first endpoint, the vertex and the second endpoint, each a bone's origin or
     * the mean of several (the shoulders' midpoint).
     */
    at: readonly [
      IAutoMovieMotionHumanFitGoals.Landmark,
      IAutoMovieMotionHumanFitGoals.Landmark,
      IAutoMovieMotionHumanFitGoals.Landmark,
    ];

    /**
     * The measured angle in degrees, strictly between 0 and 180: its value for a novice
     * and an elite and its trial scatter, drawn for this performer and occurrence.
     */
    degrees: IAutoMovieMotionHumanVariation.IRange;
  }

  /** Where a fit puts the centre of mass. */
  export interface IFitCentre {
    /** The frame the distance is measured from: its origin, along its -Z. */
    of: IAutoMovieMotionFrameTarget;

    /**
     * The measured distance behind the origin, metres, drawn for this performer and
     * occurrence.
     */
    behind: IAutoMovieMotionHumanVariation.IRange;
  }

  /** A fitted posture and the draws it used. */
  export interface IFitted {
    /**
     * The posture: root, attitude and joints fitted, its limb goals cleared, since the
     * joints carry every hold.
     */
    posture: IAutoMovieMotionHumanPosture;

    /** The angles and the centre distance drawn, for the part's report. */
    uses: readonly IAutoMovieMotionHumanVariation.IUse[];
  }
  /** `trajectory`'s inputs. */
  export interface ITrajectory {
    /** The window's first second. */
    start: number;

    /** The window's last second. */
    end: number;

    /**
     * The value at a second of the window, one number per component; the
     * trajectory passes through it at every knot and misses it by at most
     * `tolerance` between them.
     */
    sample: (t: number) => readonly number[];

    /**
     * The largest miss accepted, in the value's unit; the film's refinement (1 mm) when
     * absent.
     */
    tolerance?: number;

    /** The finest knot spacing, seconds; 1/120 s when absent. */
    step?: number;

    /** Seconds the trajectory passes without stopping; none when absent. */
    marks?: readonly number[];

    /** Seconds the trajectory splits at, at rest on both sides; none when absent. */
    breaks?: readonly number[];
  }
}
