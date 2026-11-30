import type { IAutoMovieRigidTransform } from "../geometry/IAutoMovieRigidTransform";
import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type { IAutoMovieMotionContactFreedom } from "./IAutoMovieMotionContactFreedom";
import type { IAutoMovieMotionFrameTarget } from "./IAutoMovieMotionFrameTarget";

/**
 * An effector held to a target frame over a window: which point of an entity
 * makes the contact, the frame it is held to, how it arrives, what it may move
 * freely, how closely it must hold, and whether the target is read once or
 * tracked.
 *
 * The effector's type is the vocabulary's own (a person's hand or foot, a
 * hoof, a crane hook), so one goal contract serves every entity. The window is
 * not part of the goal: the command that takes the goal names the instants it
 * holds between. The target is a reference read at the sampled second
 * (`IAutoMovieMotionFrameTarget`), so a goal on a moving thing follows it.
 *
 * @template Effector The vocabulary's effector union.
 */
export interface IAutoMovieMotionGoal<Effector> {
  /** The point that makes the contact. */
  effector: Effector;

  /** The frame it is held to. */
  target: IAutoMovieMotionFrameTarget;

  /** The effector's frame in the target frame; the target's own when absent. */
  offset?: IAutoMovieRigidTransform;

  /**
   * How the effector's frame meets the target's. `contact` opposes them: the
   * effector's outward +Y faces into the target's +Y, so a palm or a cloth's
   * face lies on the surface. `frame` makes them coincide, for a place in free
   * space (a prop presented, a hand held out). When absent, `contact` for a
   * `site` target and `frame` for any other. A free turn about the normal is
   * the `slab` freedom, which settles at the turn nearest the effector's
   * attitude on entry.
   */
  align?: "contact" | "frame";

  /**
   * The direction the effector arrives along, a unit vector in the target
   * frame; -Y (into the surface) when absent.
   */
  approach?: IAutoMovieVector3;

  /**
   * How far before the goal, metres, the effector travels in a straight line
   * along `approach` (an aligned insertion, the last stretch of a set-down);
   * no straight segment when absent.
   */
  setback?: number;

  /**
   * How far after the release, metres, the effector leaves in a straight line
   * back along `approach`; no straight segment when absent.
   */
  retreat?: number;

  /**
   * What the held contact may move freely (`IAutoMovieHumanLimbGoal.freedom`);
   * when absent, the contact's rotation is weighed against the limb's comfort
   * rather than held exactly.
   */
  freedom?: IAutoMovieMotionContactFreedom;

  /**
   * How closely the effector must hold its target; the vocabulary's default
   * point and turn tolerances when absent (for a person, the `contact.point`
   * and `contact.turn` defaults).
   */
  tolerance?: IAutoMovieMotionGoal.ITolerance;

  /**
   * How much of the limb's reach a goal may use before the command recruits
   * the body (lower, rise, lean, turn, step); the vocabulary's default margin
   * when absent (for a person, the `reach.margin` default).
   */
  margin?: IAutoMovieMotionGoal.Margin;

  /**
   * `frozen` reads the target once, at the opening second of the window that
   * holds the goal; `live` reads it at every second. When absent, a target on
   * an entity that moves on its own (a performer, a vehicle, an animal) is
   * `live` and any other is `frozen`.
   */
  track?: "frozen" | "live";

  /**
   * For a `live` target on another performer, how many seconds earlier its
   * pose is read while the effector approaches: that performer's reaction
   * delay. From the contact instant of the window that holds the goal
   * onward, the target is read as it is, so a held contact never lags its
   * site. Seconds, at least 0; the vocabulary's default delay when absent
   * (for a person, the performer's seeded draw of the generic reaction range,
   * `AutoMovieMotionHumanVariation.reaction`).
   */
  delay?: number;
}

/** Companion types of {@link IAutoMovieMotionGoal}. */
export namespace IAutoMovieMotionGoal {
  /**
   * The region the effector's point and turn must lie in, after the
   * constraint forms of Drake's `InverseKinematics` (a point in a ball or a
   * box, a turn within an angle or a cone). Either part absent takes the
   * vocabulary's default tolerance for it.
   */
  export interface ITolerance {
    /** Where the effector's point may lie, in the target frame. */
    position?: Position;

    /** How far the effector's turn may stray from the goal's. */
    rotation?: Rotation;
  }

  /** A point region: a ball or an axis-aligned box in the target frame. */
  export type Position = IBall | IBox;

  /** A turn region: an angle about any axis, or a cone about one axis. */
  export type Rotation = IAngle | ICone;

  /** A ball about the goal point. */
  export interface IBall {
    /** The variant's tag. */
    type: "ball";
    /** Its radius, metres. */
    radius: number;
  }

  /** An axis-aligned box in the target frame. */
  export interface IBox {
    /** The variant's tag. */
    type: "box";
    /** The box's least corner, metres, in the target frame. */
    lower: IAutoMovieVector3;
    /** The box's greatest corner, metres, in the target frame. */
    upper: IAutoMovieVector3;
  }

  /** A turn within an angle of the goal's, about any axis. */
  export interface IAngle {
    /** The variant's tag. */
    type: "angle";
    /** The largest angle, degrees. */
    degrees: number;
  }

  /**
   * An effector axis kept within a cone about a target axis (a gaze, a
   * pointing tool), its turn about that axis free.
   */
  export interface ICone {
    /** The variant's tag. */
    type: "cone";
    /** The effector's axis, a unit vector in its own frame. */
    axis: IAutoMovieVector3;
    /** The cone's axis, a unit vector in the target frame. */
    target: IAutoMovieVector3;
    /** The cone's half angle, degrees. */
    degrees: number;
  }

  /** How much of a limb's reach a goal may use. */
  export type Margin = IShare | IBend;

  /** A share of the limb's full length. */
  export interface IShare {
    /** The variant's tag. */
    type: "share";
    /** The share, in (0, 1]. */
    share: number;
  }

  /**
   * A least flexion of the limb's middle joint (an elbow or a knee kept bent
   * at least this much, as Morrey et al. 1981 report for tasks of daily
   * living).
   */
  export interface IBend {
    /** The variant's tag. */
    type: "bend";
    /** The least flexion, degrees. */
    least: number;
  }
}
