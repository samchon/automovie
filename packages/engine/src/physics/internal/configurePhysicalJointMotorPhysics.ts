import type {
  IAutoMovieConfigurePhysicalJointMotor,
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalJointMotorCommand,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieEngineXpbdJoint } from "../AutoMovieEngineXpbdJoint";
import type { AutoMovieEngineXpbdWorld } from "../AutoMovieEngineXpbdWorld";
import { AutoMovieEnginePhysics } from "../AutoMovieEnginePhysics";

/*
 * Apply one joint's bounded quaternion PD command
 * (physicalJointMotorCommand) to its joint's implicit velocity motors,
 * each with its axis's declared torque bound in both directions.
 */
export function configurePhysicalJointMotorPhysics(
  input: IConfigurePhysicalJointMotorInput,
): IAutoMovieConfigurePhysicalJointMotor.IResult {
  const command: IAutoMoviePhysicalJointMotorCommand.IOutput =
    AutoMovieEnginePhysics.physicalJointMotorCommand({
      ...input,
      timestep: input.world.timestep,
    });
  // The posture alone: the same PD without its feed-forward torque, which a
  // support cascade's posture rows track as motion (`solveXpbdSupportCascade`).
  const posture: IAutoMoviePhysicalJointMotorCommand.IOutput | undefined =
    input.feedForward === undefined
      ? undefined
      : AutoMovieEnginePhysics.physicalJointMotorCommand({
          ...input,
          feedForward: undefined,
          timestep: input.world.timestep,
        });
  for (const [index, axis] of command.axes.entries()) {
    const declared: IAutoMoviePhysicalJoint["axes"][number] =
      input.joint.axes[index]!;
    // A driven motor keeps both directions' bounds, so a solve that turns
    // its impulse against the PD's own demand, as the support cascade may,
    // still meets that direction's own strength; an undriven one has none.
    const active: boolean = axis.maximumTorque > 0;
    const forward: number = active ? declared.maximumTorque : 0;
    const reverse: number = active
      ? (declared.reverseTorque ?? declared.maximumTorque)
      : 0;
    const target: number = posture ? posture.axes[index]!.speed : axis.speed;
    const at: number = input.native.motors.findIndex(
      (entry) => entry.key === axis.axis,
    );
    input.native.motors.splice(at < 0 ? input.native.motors.length : at, 1, {
      key: axis.axis,
      value: {
        speed: axis.speed,
        damping: axis.damping,
        maximumTorque: forward,
        ...(reverse !== forward ? { reverseTorque: reverse } : {}),
        ...(target !== axis.speed ? { target } : {}),
      },
    });
  }
  return { error: command.error, saturated: command.saturated };
}

interface IConfigurePhysicalJointMotorInput {
  world: AutoMovieEngineXpbdWorld;
  native: AutoMovieEngineXpbdJoint;
  joint: IAutoMoviePhysicalJoint;
  current: IAutoMovieQuaternion;
  target: IAutoMovieQuaternion;
  velocity: IAutoMovieVector3;
  targetVelocity: IAutoMovieVector3;
  strength: number;
  feedForward?: IAutoMovieVector3;
  stiffnessScale?: number;
  dampingScale?: number;
}
