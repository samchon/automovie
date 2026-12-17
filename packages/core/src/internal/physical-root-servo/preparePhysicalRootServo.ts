import type {
  IAutoMoviePhysicalJointAxis,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { AutoMovieCorePhysicalRootServo } from "../../physics/solver/AutoMovieCorePhysicalRootServo";
import type { AutoMovieCorePhysicalTracking } from "../../physics/solver/AutoMovieCorePhysicalTracking";
import { preparePhysicalJointInertia } from "../physical-mass-properties/preparePhysicalJointInertia";
import { PHYSICAL_STANCE_BALANCE_TORSO_ERROR } from "../physical-stance/PHYSICAL_STANCE_BALANCE_TORSO_ERROR";
import { saturatePhysicalStanceBalance } from "../physical-stance/saturatePhysicalStanceBalance";
import { preparePhysicalTrackingTorque } from "../physical-tracking/preparePhysicalTrackingTorque";
import { multiply } from "../rotation/quaternion";
import { subtract } from "../vectors/vector3";
import type { PhysicalRootLatchedHeading } from "./PhysicalRootLatchedHeading";
import { preparePhysicalRootLatchedHeading } from "./preparePhysicalRootLatchedHeading";

/** Prepare the trunk's orientation servo: held attitude and step moment. */
export function preparePhysicalRootServo(
  prepared: AutoMovieCorePhysicalRootServo.IPrepareInput,
): (
  input: AutoMovieCorePhysicalRootServo.IInput,
) => AutoMovieCorePhysicalRootServo.IResult {
  const { body, base } = prepared;
  const latchedHeading: PhysicalRootLatchedHeading = preparePhysicalRootLatchedHeading(
    (body.supportTracking?.pattern ?? body.balance?.pattern)?.limbs ?? [],
  );
  const { rootTorque } = body;
  const inertia = preparePhysicalJointInertia(base);
  const worldAxes: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  const torque:
    | ReturnType<typeof AutoMovieCorePhysicalTracking.prepareTorque>
    | undefined =
    rootTorque &&
    preparePhysicalTrackingTorque(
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
  return (
    input: AutoMovieCorePhysicalRootServo.IInput,
  ): AutoMovieCorePhysicalRootServo.IResult => {
    const { rootIntent } = input;
    const intended: IAutoMovieQuaternion = input.internal
      ? multiply(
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
        ? saturatePhysicalStanceBalance(
            rotation,
            intended,
            PHYSICAL_STANCE_BALANCE_TORSO_ERROR,
          )
        : rootIntent.pose.rotation,
      subtract(
        base.angvel(),
        rootIntent.angularVelocity,
      ),
      inertia(worldAxes),
      input.strength,
    ).torque,
  };
  };
}
