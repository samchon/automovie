import type { IAutoMovieRigidTransform } from "../../../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";
import type { AutoMovieHumanoidBone } from "../../../skeleton/AutoMovieHumanoidBone";
import type { IAutoMovieMotionFrameTarget } from "../../frame/IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionPhases } from "../../schedule/IAutoMovieMotionPhases";
import type { IAutoMovieMotionHumanBase } from "../authoring/IAutoMovieMotionHumanBase";
import type { IAutoMovieMotionHumanQuantity } from "../authoring/IAutoMovieMotionHumanQuantity";
import type { IAutoMovieMotionHumanVariation } from "../authoring/IAutoMovieMotionHumanVariation";
import type { AutoMovieMotionHumanChannel } from "../performance/AutoMovieMotionHumanChannel";
import type { IAutoMovieMotionHumanPhases } from "../timing/IAutoMovieMotionHumanPhases";
import type { IAutoMovieMotionHumanPosture } from "./IAutoMovieMotionHumanPosture";

/**
 * Pose commands: whole-body key postures on the act's clock and angles added over
 * the posture before them.
 *
 * The phases name each key or window. Keyed channels pass through their
 * values at those instants with a continuous rate and stop at marked keys.
 */
export namespace IAutoMovieMotionHumanPose {
  /** Fixed query data. The compiler binds the performer, carrier or live sampler separately. */
  export type IQuery =
    | { type: "lower"; knee?: number | undefined }
    | { type: "hips" }
    | { type: "resolve" }
    | { type: "display" }
    | { type: "carry"; origin: IAutoMovieRigidTransform }
    | { type: "placement" }
    | { type: "distance" }
    | { type: "trajectory"; window: Omit<ITrajectory, "sample"> }
    | { type: "rest"; support: IRest["support"] };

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
     * The posture: its root, heading, tips, joints and limb goals, in the keys'
     * frame. A limb goal stands still: each limb either holds the same goal in
     * every key or none.
     */
    posture: IAutoMovieMotionHumanPosture;

    /** Height added to the posture's root, a share of the stature; 0 when absent. */
    lift?: number;

    /**
     * The root's velocity at the key, metres per second in the keys' frame: a push
     * that leaves a body coasting or a contact made at speed. Absent, the path rests
     * at the first and the last key and passes the others on their neighbours' slopes.
     */
    velocity?: IAutoMovieVector3;

    /**
     * The velocity leaving the key where an impact or a push changes it, metres per
     * second in the keys' frame; `velocity` is then the one arriving. Absent, the
     * path leaves at `velocity`.
     */
    after?: IAutoMovieVector3;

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
     * The frame the keys are stated in: `world`; `entry`, the root's placement as the
     * act was entered, where a joint a key leaves out keeps its entered angle; or a
     * live frame. `world` when absent.
     */
    frame?: "world" | "entry" | IAutoMovieMotionFrameTarget;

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

  /** A sequence of exercise shapes with optional bearing contacts. */
  export interface IExercise<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /**
     * The shapes in increasing time. A shape's yaw is relative to entry and
     * its lift is a fraction of stature. With support these are fit preferences.
     * Without support, give at least two keys. Their positions use the entry root.
     */
    keys: readonly IAutoMovieMotionHumanBase.ISupportKey<Instant>[];

    /** Bearing contacts over the action, with its balance and ending base. */
    support?: IExerciseSupport<Instant>;
  }

  /** The support fit and contact windows of an exercise. */
  export type IExerciseSupport<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > = Pick<
    IAutoMovieMotionHumanBase.ISupport<Instant>,
    "contacts" | "balance" | "ends"
  >;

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

  /**
   * One clinical angle: degrees, a number the compiler settles in degrees, a skill
   * range in degrees (`unit: "degrees"`), or a share of the joint's own range.
   */
  export type Angle =
    | number
    | IAutoMovieMotionHumanQuantity
    | IAutoMovieMotionHumanVariation.IRange
    | IRangeShare;

  /**
   * A whole-body shape that fits the performer's own joints. What it leaves out
   * follows from what bears the body.
   */
  export interface IBodyShape {
    /** Forward tilt, degrees. */
    pitch?: number | IAutoMovieMotionHumanQuantity;

    /** Tilt toward the right, degrees. */
    roll?: number | IAutoMovieMotionHumanQuantity;

    /** Turn about the vertical from the entered heading, degrees. */
    yaw?: number | IAutoMovieMotionHumanQuantity;

    /**
     * A bone that keeps its upright standing attitude while the joints below it
     * bend, such as the chest over an arched back; none when absent.
     */
    upright?: AutoMovieHumanoidBone;

    /**
     * The share of its own range that no unstated angle exceeds; the whole range
     * when absent.
     */
    within?: number | IAutoMovieMotionHumanQuantity;

    /** Clinical joint angles, all three of a joint or only those that matter. */
    joints: Partial<
      Record<AutoMovieHumanoidBone, readonly [Angle, Angle, Angle] | IJointShape>
    >;
  }

  /** The clinical angles of one joint that a shape states. */
  export interface IJointShape {
    /** Flexion. */
    flexion?: Angle;

    /** Abduction, or the bend toward the right for the spine, neck and head. */
    abduction?: Angle;

    /** Outward rotation, or the turn toward the left for the spine, neck and head. */
    twist?: Angle;
  }

  /** An angle that fits the performer's own joint. */
  export interface IRangeShare {
    /** The variant. */
    type: "jointRange";

    /**
     * The share of the angle's positive limit on this joint; a negative share goes
     * toward the negative one.
     */
    share: number | IAutoMovieMotionHumanQuantity;

    /** The limit a positive share goes toward; `maximum` when absent. */
    toward?: "maximum" | "minimum";
  }

  /** Where a supported posture puts the centre of mass: a sprinter's weight behind the line. */
  export interface IFitCentre {
    /** The frame the distance is measured from: its origin, along its -Z. */
    of: IAutoMovieMotionFrameTarget;

    /**
     * The measured distance behind the origin, metres, drawn for this performer and
     * occurrence. A distance for each sex is read for the performer's sex, and
     * a performer without a sex leaves the centre free.
     */
    behind:
      | IAutoMovieMotionHumanVariation.IRange
      | Readonly<Record<"female" | "male", IAutoMovieMotionHumanVariation.IRange>>;
  }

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
