import type { IAutoMovieRigidTransform } from "../geometry/IAutoMovieRigidTransform";
import type { AutoMovieMotionHumanChannel } from "./AutoMovieMotionHumanChannel";
import type { IAutoMovieMotionFrameTarget } from "./IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionHumanJoints } from "./IAutoMovieMotionHumanJoints";
import type { IAutoMovieMotionHumanPhases } from "./IAutoMovieMotionHumanPhases";
import type { IAutoMovieMotionHumanPosture } from "./IAutoMovieMotionHumanPosture";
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
     * The surface the keys rest on: each written posture is moved along +Y so
     * that its lowest point lies on the surface. None when absent. Declared but
     * not implemented: a command given it throws, so leave it out.
     */
    support?: IAutoMovieMotionFrameTarget;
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
     * bone, each bone's `[flexion, abduction, twist]`.
     */
    angles: IAutoMovieMotionHumanJoints.Angles;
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
