import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { pendingKernel } from "../internal/pendingKernel";
import type { IAutoMovieEnginePrepared } from "./IAutoMovieEnginePrepared";
import type { IAutoMovieEngineRefusal } from "./IAutoMovieEngineRefusal";

/**
 * How a body is turned: banked by its acceleration, slewed from one attitude to
 * another, or held to a greatest turning speed.
 *
 * Use it for aircraft, drones, birds, spacecraft and any joint whose turning
 * speed is bounded. For a two-wheeler's lean use
 * `AutoMovieEngineMotionVehicle.lean`, and for a rotation between keys
 * `AutoMovieEngineMotionKeyCurve.prepareRotation`.
 *
 * Skill and seed change nothing here.
 */
export namespace AutoMovieEngineMotionAttitude {
  /** A body carried by one force along its own up axis. */
  export interface ICoordinated {
    /** The body's acceleration, world metres per second squared. */
    acceleration: IAutoMovieVector3;

    /** The world direction the nose points along, any nonzero length. */
    forward: IAutoMovieVector3;

    /**
     * Gravity, world metres per second squared;
     * `AutoMovieEngineGravity.DOWN` when absent.
     */
    gravity?: IAutoMovieVector3;
  }

  /** A coordinated attitude. */
  export interface ICoordinatedResult {
    /**
     * The attitude: +Y along the carrying force and +Z as near `forward` as
     * that leaves.
     */
    rotation: IAutoMovieQuaternion;

    /** The angle of +Y from straight against gravity, degrees, 0 to 180. */
    tilt: number;

    /** The bank about the nose, degrees, positive toward the body's left. */
    bank: number;

    /** The carrying force over the weight; 1 in level unaccelerated flight. */
    load: number;
  }

  /** Why a coordinated attitude is refused. */
  export type CoordinatedRefusal = "freefall" | "forward";

  /**
   * Turns a body so the force along its up axis gives it its acceleration.
   *
   * A level turn of curvature `κ` at speed `v` banks by `atan(v² κ / g)`. A
   * body accelerating level at `a` tilts by `atan(a / g)`.
   *
   * Follows the flat outputs of Mellinger and Kumar 2011, "Minimum snap
   * trajectory generation and control for quadrotors", section III.
   *
   * @param props The acceleration, nose direction and gravity.
   * @returns The attitude, or a refusal: `freefall` when the acceleration is
   *   gravity's own, which leaves no force (keep the attitude before it);
   *   `forward` when the nose lies along the force (give another direction).
   * @todo Not implemented: the call throws until its body lands.
   */
  export function coordinated(
    props: ICoordinated,
  ):
    | IAutoMovieEnginePrepared<ICoordinatedResult>
    | IAutoMovieEngineRefusal<CoordinatedRefusal> {
    return pendingKernel("AutoMovieEngineMotionAttitude.coordinated", [props]);
  }

  /** A rest-to-rest turn from one attitude to another. */
  export interface ISlew {
    /** The attitude turned from. */
    from: IAutoMovieQuaternion;

    /** The attitude turned to. */
    to: IAutoMovieQuaternion;

    /** The film second the turn begins. */
    start: number;

    /** The greatest turning speed, degrees per second, positive. */
    rate: number;

    /**
     * The greatest change of turning speed, degrees per second squared,
     * positive.
     */
    acceleration: number;

    /** The greatest jerk, degrees per second cubed, positive. */
    jerk: number;
  }

  /** A rotation with its turning speed. */
  export interface IState {
    /** The rotation, a unit quaternion. */
    rotation: IAutoMovieQuaternion;

    /** The angular velocity, a world axis scaled by radians per second. */
    angularVelocity: IAutoMovieVector3;
  }

  /** A prepared turn. */
  export interface ISlewPlan {
    /** The film second the turn begins. */
    from: number;

    /** The film second it ends at rest. */
    to: number;

    /** The angle turned, degrees, 0 to 180. */
    angle: number;

    /**
     * The attitude at a film second, at rest outside the turn.
     *
     * @param seconds Film seconds.
     * @returns A fresh state.
     */
    at: (seconds: number) => IState;
  }

  /**
   * Turns a body between two attitudes about one fixed axis, from rest to rest
   * and within its limits.
   *
   * It takes the shorter way round. The angle runs on the jerk-limited profile
   * of `AutoMovieEngineMotionProfile`. No refusal.
   *
   * Follows the eigenaxis rotation of Wie 2008, Space Vehicle Dynamics and
   * Control, section 7.3.
   *
   * @param props The two attitudes, the start and the limits.
   * @returns The prepared turn.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function slew(props: ISlew): ISlewPlan {
    return pendingKernel("AutoMovieEngineMotionAttitude.slew", [props]);
  }

  /** Rotations held to a greatest turning speed over a window. */
  export interface ILimit {
    /**
     * The asked rotations at a film second, one per joint, always in the same
     * order.
     */
    rotations: (seconds: number) => readonly IAutoMovieQuaternion[];

    /** Each joint's greatest turning speed, degrees per second, positive. */
    speeds: readonly number[];

    /** The film second the limit begins; the asked rotations hold there. */
    from: number;

    /** The film second the limit ends, after `from`. */
    to: number;

    /** Seconds between the limited keys; 1/240 when absent. */
    step?: number;
  }

  /** A limited set of joints. */
  export interface ILimited {
    /**
     * The limited rotations at a film second, in the joints' order.
     *
     * @param seconds Film seconds. Outside the window they are the asked ones.
     * @returns Fresh unit quaternions.
     */
    at: (seconds: number) => IAutoMovieQuaternion[];

    /** Each joint's greatest lag behind its asked rotation, degrees. */
    lag: readonly number[];

    /**
     * Each joint's remaining lag at `to`, degrees. Where it is not 0, give a
     * later `to` so the joint catches up.
     */
    remaining: readonly number[];
  }

  /**
   * Caps how fast each joint turns over a window, following its asked rotation
   * as closely as the cap allows.
   *
   * Use it on a blend or a cut whose joints would otherwise snap. Keys are
   * prepared once from `from`. No refusal: a joint that cannot catch up reports
   * its `remaining` lag.
   *
   * Follows Godot's `LimitAngularVelocityModifier3D` (Godot 7c97c29,
   * `scene/3d/limit_angular_velocity_modifier_3d.cpp`, MIT).
   *
   * @param props The asked rotations, their caps and the window.
   * @returns The limited rotations and each joint's lag.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function limit(props: ILimit): ILimited {
    return pendingKernel("AutoMovieEngineMotionAttitude.limit", [props]);
  }
}
