import type { IAutoMoviePhysicalSimulationInput } from "@automovie/interface";

import type { AutoMovieEngineXpbdJoint } from "../../physics/AutoMovieEngineXpbdJoint";
import type { AutoMovieEngineXpbdWorld } from "../../physics/AutoMovieEngineXpbdWorld";
import type { IAutoMovieEnginePhysicalBinding } from "../../physics/IAutoMovieEnginePhysicalBinding";
import { prepareConfigurePhysicalJointMotor } from "../physical-joint-actuation/prepareConfigurePhysicalJointMotor";

/**
 * Prepare a body's withdrawal of all default actuator effort, applied once:
 * clear its forces and torques and set every joint's motors to zero strength,
 * keeping passive damping and the joint constraints.
 */
export function preparePhysicalTrackingRelease(
  world: AutoMovieEngineXpbdWorld,
  body: IAutoMoviePhysicalSimulationInput.IBody,
  bound: IAutoMovieEnginePhysicalBinding,
): () => void {
  const at: number = bound.ids.indexOf(body.id);
  const segments: IAutoMovieEnginePhysicalBinding["segments"][number] =
    bound.segments[at]!;
  const joints: IAutoMovieEnginePhysicalBinding["joints"][number] =
    bound.joints[at]!;
  const release: AutoMovieEngineXpbdJoint["motors"][number][][] =
    body.profile.joints.map(
      (
        joint: IAutoMoviePhysicalSimulationInput.IBody["profile"]["joints"][number],
      ): AutoMovieEngineXpbdJoint["motors"][number][] =>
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
