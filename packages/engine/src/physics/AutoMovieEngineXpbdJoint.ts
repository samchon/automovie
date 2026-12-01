import type {
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalJointAxis,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieEngineXpbdBody } from "./AutoMovieEngineXpbdBody";
import type { AutoMovieEngineXpbdWorld } from "./AutoMovieEngineXpbdWorld";
import { prepareReachesXpbdJointBound } from "./internal/reachesXpbdJointBound";
import { prepareReadXpbdJointCoordinate } from "./internal/readXpbdJointCoordinate";
import { prepareReadXpbdJointDirections } from "./internal/readXpbdJointDirections";
import {
  type XpbdJointPlace,
  prepareXpbdJointPlace,
} from "./internal/respondXpbdArticulation";
import { solveXpbdJoints } from "./internal/solveXpbdJoints";

/**
 * One articulation of the engine's extended position-based dynamics world
 * (`AutoMovieEngineXpbdWorld`): the two bodies it joins, its anchor frames on
 * each, its rotational limits and one velocity motor per free axis.
 *
 * The anchors coincide (a ball joint's attachment, Mueller et al. 2020, section
 * 3.3.1). The rotation of the child's anchor frame relative to the parent's is
 * held inside the profile's limits: its free axes' coordinates `2 atan(q.axis /
 * w)` inside their boxes and its locked axes' at zero
 * (`projectPhysicalJointRotation`), and inside its clinical swing-twist limit
 * when it declares one. A motor drives its axis's relative angular velocity
 * toward a speed through implicit damping up to a torque cap.
 */
export class AutoMovieEngineXpbdJoint {
  /** Its handle, unique in its world. */
  public readonly handle: number;

  /** The parent body. */
  public readonly parent: AutoMovieEngineXpbdBody;

  /** The child body. */
  public readonly child: AutoMovieEngineXpbdBody;

  /** The profile's joint: frames, axes and limits. */
  public readonly joint: IAutoMoviePhysicalJoint;
  /** Its free axes, in the profile's order. */
  public readonly axes: readonly AutoMovieEngineXpbdJoint.IAxis[];
  /**
   * Its motion subspace's directions, free then locked, at the child frame's
   * rotation relative to the parent's.
   */
  public readonly directions: (
    relative: IAutoMovieQuaternion,
  ) => IAutoMovieVector3[];
  /**
   * Its placing of the child from the parent's present pose, at its new
   * position variables.
   */
  public readonly place: XpbdJointPlace;
  /** Velocity motors by free axis. */
  public readonly motors: (AutoMovieEngineXpbdJoint.IMotor | undefined)[] = [];

  /**
   * Join two bodies.
   *
   * @param handle Its handle, unique in its world.
   * @param parent The parent body.
   * @param child The child body.
   * @param joint The profile's joint: frames, axes and limits.
   */
  public constructor(
    handle: number,
    parent: AutoMovieEngineXpbdBody,
    child: AutoMovieEngineXpbdBody,
    joint: IAutoMoviePhysicalJoint,
  ) {
    this.handle = handle;
    this.parent = parent;
    this.child = child;
    this.joint = joint;
    this.place = prepareXpbdJointPlace(this);
    this.directions = prepareReadXpbdJointDirections(joint);
    this.axes = joint.axes.map(
      (declared): AutoMovieEngineXpbdJoint.IAxis => ({
        declared,
        unit: {
          x: declared.axis === "x" ? 1 : 0,
          y: declared.axis === "y" ? 1 : 0,
          z: declared.axis === "z" ? 1 : 0,
        },
        turn: joint.order?.indexOf(declared.axis),
        coordinate: prepareReadXpbdJointCoordinate(joint, declared),
        reaches: prepareReachesXpbdJointBound(declared),
      }),
    );
  }

  /**
   * The anchor frame on the parent, in the parent's body frame.
   *
   * @returns The profile joint's own record, not a copy; metres.
   */
  public parentFrame(): IAutoMovieRigidTransform {
    return this.joint.parentFrame;
  }

  /**
   * The anchor frame on the child, in the child's body frame.
   *
   * @returns The profile joint's own record, not a copy; metres.
   */
  public childFrame(): IAutoMovieRigidTransform {
    return this.joint.childFrame;
  }
}

/** Companion types of {@link AutoMovieEngineXpbdJoint}. */
export namespace AutoMovieEngineXpbdJoint {
  /** One free axis of the joint and its fixed values. */
  export interface IAxis {
    /** The profile's axis. */
    declared: IAutoMoviePhysicalJointAxis;

    /** Its unit vector in the joint frame. */
    unit: IAutoMovieVector3;

    /** Its place in a sequential chart's order; absent without a chart. */
    turn: number | undefined;

    /** Its coordinate in the child frame's rotation relative to the parent's. */
    coordinate: (relative: IAutoMovieQuaternion) => number | null;

    /** Whether a coordinate lies on or past one of its bounds, radians. */
    reaches: (coordinate: number) => boolean;
  }

  /** One free axis's velocity motor. */
  export interface IMotor {
    /** Target relative angular speed about the axis, radians per second. */
    speed: number;

    /** Implicit damping, newton metre seconds per radian. */
    damping: number;

    /** Torque cap toward the axis's positive direction, newton metres. */
    maximumTorque: number;

    /**
     * Torque cap toward the axis's negative direction, newton metres;
     * `maximumTorque` both ways when absent. A joint whose two directions
     * differ in strength bounds each one by its own (Herzog et al. 2016,
     * Section 2.1).
     */
    reverseTorque?: number;

    /**
     * The relative speed the PD alone asks, without its feed-forward torque,
     * radians per second: the posture a support cascade moves the joint toward
     * (`solveXpbdSupportCascade`); `speed` when absent.
     */
    target?: number;
  }

  /**
   * Prepare a motor's cap on an impulse's direction over a substep: the
   * positive direction's for a positive impulse, the negative direction's
   * otherwise.
   *
   * @param h The substep, seconds.
   * @returns The cap of a motor and the impulse whose direction picks it,
   *   newton metre seconds, never negative.
   */
  export function prepareCap(
    h: number,
  ): (motor: AutoMovieEngineXpbdJoint.IMotor, impulse: number) => number {
    return (motor, impulse) =>
      (impulse < 0
        ? (motor.reverseTorque ?? motor.maximumTorque)
        : motor.maximumTorque) * h;
  }

  /**
   * One position pass over the joints: each articulation's joints projected
   * together by the tree's direct Newton solve (`solveXpbdJointTree`), then
   * each joint outside the forest (closing a loop, or with a kinematic child)
   * by its own block correction.
   *
   * @param h The substep, seconds.
   * @returns One pass over the joints, in creation order.
   */
  export function preparePositions(
    h: number,
  ): (joints: readonly AutoMovieEngineXpbdJoint[]) => void {
    return solveXpbdJoints.preparePositions(h);
  }

  /**
   * The velocity pass of the joints' motors. Every articulation's motors are
   * solved at once over its tree (`solveXpbdArticulation`). A joint outside the
   * forest (closing a loop, or with a kinematic child) has its motor rows
   * solved together with its own attachment's three velocity rows: unknowns are
   * the attachment impulse `p` and one angular impulse `mu_i` per motor axis
   * `a_i`, the attachment rows ask the anchors' relative velocity to vanish,
   * and each motor row is the backward-Euler damper `mu_i = h c_i (s_i - v_i')`
   * on the axis's relative angular velocity after the impulse, `v_i' + mu_i /
   * (h c_i) = s_i`. A motor whose impulse exceeds its cap `tau_i h` is held at
   * the cap and the rest re-solved.
   *
   * @param h The substep, seconds.
   * @returns One pass over the joints, in creation order, with the step's
   *   contacts, which hold each tree at its supports. A root body carries the
   *   task its tree's supports should meet and their cascade's warm start.
   */
  export function prepareMotors(
    h: number,
  ): (
    joints: readonly AutoMovieEngineXpbdJoint[],
    contacts: readonly AutoMovieEngineXpbdWorld.IContact[],
  ) => void {
    return solveXpbdJoints.prepareMotors(h);
  }
}
