import type { IAutoMoviePhysicalSimulationInput } from "@automovie/interface";

import type { IAutoMovieCorePhysicalBinding } from "../../physics/constraint/IAutoMovieCorePhysicalBinding";
import type { AutoMovieCoreXpbdJoint } from "../../physics/solver/AutoMovieCoreXpbdJoint";
import type { AutoMovieCoreXpbdWorld } from "../../physics/solver/AutoMovieCoreXpbdWorld";
import { prepareConfigurePhysicalJointMotor } from "../physical-joint-actuation/prepareConfigurePhysicalJointMotor";

/**
 * Prepare a body's withdrawal of all default actuator effort, applied once:
 * clear its forces and torques and set every joint's motors to zero strength,
 * keeping passive damping and the joint constraints.
 */
export function preparePhysicalTrackingRelease(
  world: AutoMovieCoreXpbdWorld,
  body: IAutoMoviePhysicalSimulationInput.IBody,
  bound: IAutoMovieCorePhysicalBinding,
): () => void {
  const at: number = bound.ids.indexOf(body.id);
  const segments: IAutoMovieCorePhysicalBinding["segments"][number] =
    bound.segments[at]!;
  const joints: IAutoMovieCorePhysicalBinding["joints"][number] =
    bound.joints[at]!;
  const release: AutoMovieCoreXpbdJoint["motors"][number][][] =
    body.profile.joints.map(
      (
        joint: IAutoMoviePhysicalSimulationInput.IBody["profile"]["joints"][number],
      ): AutoMovieCoreXpbdJoint["motors"][number][] =>
        prepareConfigurePhysicalJointMotor({ world, joint })({
          current: { x: 0, y: 0, z: 0, w: 1 },
          target: { x: 0, y: 0, z: 0, w: 1 },
          velocity: { x: 0, y: 0, z: 0 },
          targetVelocity: { x: 0, y: 0, z: 0 },
          strength: 0,
        }).motors,
    );
  return (): void => {
    for (const rigid of segments) {
      rigid.resetForces();
      rigid.resetTorques();
    }
    if (bound.released[at] === true) return;
    for (const [index, motors] of release.entries())
      for (const [axis, motor] of motors.entries())
        joints[index]!.motors[axis] = motor;
    bound.released[at] = true;
  };
}
