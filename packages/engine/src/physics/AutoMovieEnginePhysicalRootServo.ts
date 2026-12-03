import type {
  IAutoMovieFootfallPattern,
  IAutoMoviePhysicalJointAxis,
  IAutoMoviePhysicalSimulationInput,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieSamplePhysicalTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEnginePhysicalStanceBalance } from "./AutoMovieEnginePhysicalStanceBalance";
import {
  AutoMovieEnginePhysicalTracking,
} from "./AutoMovieEnginePhysicalTracking";
import { AutoMovieEnginePhysics } from "./AutoMovieEnginePhysics";
import type { AutoMovieEngineXpbdBody } from "./AutoMovieEngineXpbdBody";

/** The servo {@link physicalRootServo} sets. */
export namespace AutoMovieEnginePhysicalRootServo {
  /**
   * Prepare the trunk's orientation servo (`trackPhysicalRoot`), which reads the
   * attitude it holds and the moment it asks for a step.
   *
   * Under internal actuation the intended attitude is turned by the stance
   * feet's heading as each was latched when its stance began, so the yaw servo
   * holds the heading the feet stand at (* the stance yaw reference latched at touchdown), and the servo acts on an
   * error saturated at `AutoMovieEnginePhysicalStanceBalance.TORSO_ERROR`
   * (`AutoMovieEnginePhysicalStanceBalance.saturate`); under an external wrench
   * it tracks the authored attitude itself. The servo is the root's three
   * rotation axes over the full turn, damped against the authored angular
   * velocity (`AutoMovieEnginePhysicalTracking.torque`), scaled by the tracking
   * strength; none without a declared root torque, a non-dynamic root or zero
   * strength.
   *
   * @param prepared The simulated body, its root's native body and the
   *   integration duration, seconds.
   * @returns From whether the root is dynamically owned, its authored intent,
   *   the tracking strength, whether actuation is internal, the feet's seating
   *   and planted poses and the lifted limbs, the intended attitude and the
   *   servo's moment, world N m.
   */
  export function prepareCompute(
    prepared: IPrepareInput,
  ): (input: IInput) => AutoMovieEnginePhysicalRootServo.IResult {
    const { body, base } = prepared;
    const latchedHeading: LatchedHeading = prepareLatchedHeading(
      (body.supportTracking?.pattern ?? body.balance?.pattern)?.limbs ?? [],
    );
    const { rootTorque } = body;
    const inertia = AutoMovieEnginePhysics.preparePhysicalJointInertia(base);
    const worldAxes: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
    const torque:
      | ReturnType<typeof AutoMovieEnginePhysicalTracking.prepareTorque>
      | undefined =
      rootTorque &&
      AutoMovieEnginePhysicalTracking.prepareTorque(
        (["x", "y", "z"] as const).map(
          (axis: "x" | "y" | "z"): IAutoMoviePhysicalJointAxis => ({
            axis,
            minimum: -Math.PI,
            maximum: Math.PI,
            channel: `root.${axis}`,
            ...rootTorque,
          }),
        ),
        prepared.dt,
      );
    return (input: IInput): AutoMovieEnginePhysicalRootServo.IResult => {
      const { rootIntent } = input;
      const intended: IAutoMovieQuaternion = input.internal
        ? AutoMovieEngineQuaternion.multiply(
            latchedHeading(input.seating, input.planted, input.swinging),
            rootIntent.pose.rotation,
          )
        : rootIntent.pose.rotation;
      if (!input.rootDynamic || !torque || input.strength <= 0)
      return { intended, orientation: { x: 0, y: 0, z: 0 } };
      const rotation: IAutoMovieQuaternion = base.rotation();
      return {
      intended,
      orientation: torque(
        rotation,
        input.internal
          ? AutoMovieEnginePhysicalStanceBalance.saturate(
              rotation,
              intended,
              AutoMovieEnginePhysicalStanceBalance.TORSO_ERROR,
            )
          : rootIntent.pose.rotation,
        AutoMovieEngineVector3.subtract(
          base.angvel(),
          rootIntent.angularVelocity,
        ),
        inertia(worldAxes),
        input.strength,
      ).torque,
    };
    };
  }

  /** What every control step of a body shares. */
  export interface IPrepareInput {
    /** Admitted body and physical controller settings. */
    body: IAutoMoviePhysicalSimulationInput.IBody;
    /** Native body at the root. */
    base: AutoMovieEngineXpbdBody;
    /** The integration duration, seconds. */
    dt: number;
  }

  /** Inputs for one control step. */
  export interface IInput {
    /** Whether the root is currently dynamic. */
    rootDynamic: boolean;
    /** Sampled authored root target. */
    rootIntent: IAutoMovieSamplePhysicalTarget.IResult;
    /** Current controller strength. */
    strength: number;
    /** Whether the internal stance servo owns the command. */
    internal: boolean;
    /** Seating anchors by endpoint bone. */
    seating?: Readonly<Record<string, IInputSeatingEntry>>;
    /** Planted foot frames by endpoint bone. */
    planted?: Readonly<Record<string, IAutoMovieRigidTransform>>;
    /** Endpoint bones currently in swing. */
    swinging: readonly string[];
  }

  /** The servo's attitude and moment. */
  export interface IResult {
    /** The attitude the trunk is held at, world. */
    intended: IAutoMovieQuaternion;
    /** The servo's moment, world N m; zero without a servo. */
    orientation: IAutoMovieVector3;
  }

  /** The `anchor` of `seating` of `IInput`. */
  export interface IInputSeatingEntryAnchor {
    /**
     * The foot's world rotation, latched when its stance began or when it last
     * touched again.
     */
    rotation: IAutoMovieQuaternion;
  }

  /** The `seating` of `IInput`. */
  export interface IInputSeatingEntry {
    /** The foot's latched support anchor; absent before it is latched. */
    anchor?: IInputSeatingEntryAnchor;
  }
}

/*
 * Prepare the limbs a stance is named from, which read the yaw the stance feet
 * stand turned by from their planted poses, as each
 * foot's world rotation was latched when its stance began or it last touched
 * again: their mean heading turn about the vertical, identity without a
 * latched foot (Pratt et al., M2V2,
 * Section VII-C: a frame fixed to the supporting foot).
 */
function prepareLatchedHeading(
  limbs: readonly IAutoMovieFootfallPattern.ILimb[],
): LatchedHeading {
  const turn = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  return (
    seating: Readonly<Record<string, ILatchedHeadingSeatingEntry>> | undefined,
    planted: Readonly<Record<string, IAutoMovieRigidTransform>> | undefined,
    swinging: readonly string[],
  ): IAutoMovieQuaternion => {
    let sum: number = 0;
    let count: number = 0;
    for (const limb of limbs) {
      const anchor: ILatchedHeadingAnchor | undefined =
      seating?.[limb.bone]?.anchor;
      const goal: IAutoMovieRigidTransform | undefined = planted?.[limb.bone];
      if (swinging.includes(limb.bone) || !anchor || !goal) continue;
      const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.multiply(
          anchor.rotation,
          AutoMovieEngineQuaternion.inverse(goal.rotation),
        ),
        { x: 0, y: 0, z: 1 },
      );
      if (Math.hypot(forward.x, forward.z) <= 0) continue;
      sum += Math.atan2(forward.x, forward.z);
      count += 1;
    }
    return count > 0
      ? turn(((sum / count) * 180) / Math.PI)
      : { x: 0, y: 0, z: 0, w: 1 };
  };
}

/*
 * A body's latched heading.
 */
type LatchedHeading = (
  seating: Readonly<Record<string, ILatchedHeadingSeatingEntry>> | undefined,
  planted: Readonly<Record<string, IAutoMovieRigidTransform>> | undefined,
  swinging: readonly string[],
) => IAutoMovieQuaternion;

interface ILatchedHeadingSeatingEntryAnchor {
  rotation: IAutoMovieQuaternion;
}

interface ILatchedHeadingAnchor {
  rotation: IAutoMovieQuaternion;
}

interface ILatchedHeadingSeatingEntry {
  anchor?: ILatchedHeadingSeatingEntryAnchor;
}
