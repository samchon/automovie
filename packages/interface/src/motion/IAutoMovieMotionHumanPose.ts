import type { IAutoMovieRigidTransform } from "../geometry/IAutoMovieRigidTransform";
import type { AutoMovieHumanoidBone } from "../skeleton/AutoMovieHumanoidBone";
import type { AutoMovieMotionHumanChannel } from "./AutoMovieMotionHumanChannel";
import type { IAutoMovieMotionFrameTarget } from "./IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionHumanPhases } from "./IAutoMovieMotionHumanPhases";
import type { IAutoMovieMotionHumanPosture } from "./IAutoMovieMotionHumanPosture";
import type { IAutoMovieMotionHumanVariation } from "./IAutoMovieMotionHumanVariation";
import type { IAutoMovieMotionPhases } from "./IAutoMovieMotionPhases";

/**
 * Pose commands: whole-body key postures on the act's clock, angles added over
 * the posture before them, and the root's keyed rigid placement
 * (`AutoMovieMotionHumanPose`).
 *
 * Every command's props carry the act's phases; its instants name the keys or
 * the window. Keyed values move on the minimum-jerk path through every key at
 * its instant (Flash and Hogan 1985), continuous in rate and acceleration at
 * interior keys and at rest only at the first and the last.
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
    at: Instant;

    /**
     * The posture: its root, heading, tips, joints and limb goals, in the
     * world. A limb goal stands still: each limb either holds the same goal in
     * every key or none.
     */
    posture: IAutoMovieMotionHumanPosture;

    /**
     * The attitude as a lying heading and turn, in place of the posture's yaw,
     * pitch and roll: the path then moves the heading and the turn, so the
     * body rolls about its own long axis however far it turns, never through
     * the tips' singular chart at a quarter turn of pitch. Either every key
     * gives it or none does. Absent: the posture's own yaw, pitch and roll.
     */
    lying?: ILying;
  }

  /**
   * Key postures of an act, in clock order (`AutoMovieMotionHumanPose.keys`).
   *
   * @template Instant The instants the phases name.
   */
  export interface IKeys<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases, whose instants the keys name. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /**
     * The keys, at least two, their instants rising; two keys of the same
     * posture make a stop.
     */
    keys: readonly IKey<Instant>[];

    /**
     * The channels the keys write, which the part claims exclusively over its
     * window; every channel when absent. Name fewer to let other parts drive
     * the rest, such as the arms over a keyed trunk.
     */
    channels?: readonly AutoMovieMotionHumanChannel[];

    /**
     * The level surface the keys rest on: each written posture is moved along
     * +Y so that its lowest collider lies at the height of the surface frame's
     * origin, read at that second. A floor is the `surface` under the body, a
     * bed or a table a prop's site. None when absent: the keys' root heights
     * are written as stated.
     */
    support?: IAutoMovieMotionFrameTarget;

    /**
     * The bone the keys place: each key's root X and Z are this bone's
     * horizontal place instead of the root's, and each written posture's root
     * moves in X and Z so the bone stands on the keys' path, as a body rolling
     * about its long axis keeps its pelvis over one spot or carries it along
     * the floor. None when absent: the keys place the root.
     */
    pivot?: AutoMovieHumanoidBone;
  }

  /**
   * A lying body's attitude: its heading and its turn about its own long axis
   * (`AutoMovieMotionHumanPose.lying`).
   *
   * The supine body lies with the head toward the heading's back and the
   * chest up; the turn rolls it about its long axis from there.
   */
  export interface ILying {
    /** The supine heading, degrees about +Y: the head toward its back. */
    yaw: number;

    /**
     * The turn about the long axis, degrees: 0 on the back, 90 on the left
     * side, 180 or -180 face down, -90 on the right side; a roll keeps adding
     * turns.
     */
    turn: number;
  }

  /**
   * Angles added over the posture before them through a window
   * (`AutoMovieMotionHumanPose.add`): a startle's neck flexion, a fist's
   * curl, a stage's clinical angles over a fall.
   *
   * @template Instant The instants the phases name.
   */
  export interface IAdd<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > extends IAutoMovieMotionPhases.IInfluence<Instant> {
    /** The act's phases, whose instants the window names. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /**
     * The clinical angles added at the influence's full weight, degrees by
     * bone, each bone's `[flexion, abduction, twist]`; an angle that differs
     * with skill is a range read at the performer's skill with their style
     * and the instance's scatter (`AutoMovieMotionHumanVariation.quantity`).
     */
    angles: IAutoMovieMotionHumanPose.Angles;
  }

  /**
   * Clinical `[flexion, abduction, twist]` degrees by bone, each angle a
   * number or a skill range in degrees.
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
    at: Instant;

    /**
     * The root's placement in the command's frame: the rig origin's position,
     * metres, and the whole body's attitude.
     */
    root: IAutoMovieRigidTransform;
  }

  /**
   * The root's keyed rigid placement over an act, keeping no plant
   * (`AutoMovieMotionHumanPose.root`): a body falling, tipping or carried off
   * its feet. A ballistic arc is `AutoMovieMotionHumanFlight.ballistic`'s.
   *
   * @template Instant The instants the phases name.
   */
  export interface IRoot<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases, whose instants the keys name. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** The keys, at least two, their instants rising. */
    keys: readonly IRootKey<Instant>[];

    /**
     * The frame the keys are in: `entry`, the root's placement as the act was
     * entered, so a fall reads the same from any start; `world`, the world.
     * `entry` when absent.
     */
    frame?: "entry" | "world";
  }
}
