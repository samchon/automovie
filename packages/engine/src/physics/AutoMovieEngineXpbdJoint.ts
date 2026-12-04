import type {
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalJointAxis,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEnginePhysicalJointChart } from "./AutoMovieEnginePhysicalJointChart";
import { AutoMovieEnginePhysics } from "./AutoMovieEnginePhysics";
import type { AutoMovieEngineXpbdBody } from "./AutoMovieEngineXpbdBody";
import { prepareReachesXpbdJointBound } from "./internal/prepareReachesXpbdJointBound";
import { prepareReadXpbdJointCoordinate } from "./internal/prepareReadXpbdJointCoordinate";
import { prepareReadXpbdJointDirections } from "./internal/prepareReadXpbdJointDirections";
import { prepareReadXpbdJointRelation } from "./internal/prepareReadXpbdJointRelation";
import { respondXpbdArticulation } from "./internal/respondXpbdArticulation";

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
  /** The chart's prepared rotation and direction operations. */
  public readonly chart: AutoMovieEngineXpbdJoint.IChart | undefined;
  /** Project the live relative rotation into the joint's profile limits. */
  public readonly project: (relative: IAutoMovieQuaternion) => IAutoMovieQuaternion;
  /** Apply the clinical swing-twist limit when declared. */
  public readonly limit: ((relative: IAutoMovieQuaternion) => IAutoMovieQuaternion) | undefined;
  /** Its free axes, in the profile's order. */
  public readonly axes: readonly AutoMovieEngineXpbdJoint.IAxis[];
  /**
   * Its motion subspace's directions, free then locked, at the child frame's
   * rotation relative to the parent's.
   */
  public readonly directions: (
    relative: IAutoMovieQuaternion,
    angles?: readonly number[],
  ) => IAutoMovieVector3[];
  /**
   * Its placing of the child from the parent's present pose, at its new
   * position variables.
   */
  public readonly place: respondXpbdArticulation.XpbdJointPlace;
  /** The normalised relative rotation of the anchor frames at the live pose. */
  public readonly relation: () => IAutoMovieQuaternion;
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
    this.chart = joint.order === undefined ? undefined : {
      nearest: AutoMovieEnginePhysicalJointChart.prepareNearest(joint),
      compose: AutoMovieEnginePhysicalJointChart.prepareCompose(joint.order),
      directions: AutoMovieEnginePhysicalJointChart.prepareDirections(joint.order),
    };
    this.project = AutoMovieEnginePhysics.prepareProjectPhysicalJointRotation(joint);
    this.limit = joint.swingTwist === undefined
      ? undefined
      : AutoMovieEnginePhysics.prepareLimitPhysicalSwingTwist(joint.swingTwist);
    this.place = respondXpbdArticulation.prepareXpbdJointPlace(this);
    this.relation = prepareReadXpbdJointRelation(this);
    this.directions = prepareReadXpbdJointDirections(joint, this.chart);
    this.axes = joint.axes.map(
      (declared): AutoMovieEngineXpbdJoint.IAxis => {
        const turn: number | undefined = joint.order?.indexOf(declared.axis);
        return {
          declared,
          unit: {
            x: declared.axis === "x" ? 1 : 0,
            y: declared.axis === "y" ? 1 : 0,
            z: declared.axis === "z" ? 1 : 0,
          },
          turn,
          coordinate: prepareReadXpbdJointCoordinate(joint, declared, turn),
          reaches: prepareReachesXpbdJointBound(declared),
        };
      },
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
  /** The fixed operations of a sequential joint chart. */
  export interface IChart {
    nearest: (relative: IAutoMovieQuaternion) => number[];
    compose: (values: readonly number[]) => IAutoMovieQuaternion;
    directions: (values: readonly number[]) => IAutoMovieVector3[];
  }

  /** One free axis of the joint and its fixed values. */
  export interface IAxis {
    /** The profile's axis. */
    declared: IAutoMoviePhysicalJointAxis;

    /** Its unit vector in the joint frame. */
    unit: IAutoMovieVector3;

    /** Its place in a sequential chart's order; absent without a chart. */
    turn: number | undefined;

    /** Its coordinate in the child frame's rotation relative to the parent's. */
    coordinate: (
      relative: IAutoMovieQuaternion,
      angles: readonly number[] | undefined,
    ) => number | null;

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
}
