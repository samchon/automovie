import type {
  AutoMovieEnginePhysics,
} from "../../physics/AutoMovieEnginePhysics";
import type {
  IConfigurePhysicalJointMotorAxis,
} from "./IConfigurePhysicalJointMotorAxis";
import {
  preparePhysicalJointMotorTerms,
} from "./preparePhysicalJointMotorTerms";

export function prepareConfigurePhysicalJointMotor(
  fixed: Pick<AutoMovieEnginePhysics.IConfigurePhysicalJointMotorInput, "world" | "joint">,
): (
  input: Omit<AutoMovieEnginePhysics.IConfigurePhysicalJointMotorInput, "world" | "joint">,
) => AutoMovieEnginePhysics.IConfigurePhysicalJointMotorResult {
  const command = preparePhysicalJointMotorTerms(
    { joint: fixed.joint, timestep: fixed.world.timestep },
    true,
  );
  const axes: readonly IConfigurePhysicalJointMotorAxis[] =
    fixed.joint.axes.map(
      (axis): IConfigurePhysicalJointMotorAxis => ({
        forward: axis.maximumTorque,
        reverse: axis.reverseTorque ?? axis.maximumTorque,
      }),
    );
  return (
    input: Omit<AutoMovieEnginePhysics.IConfigurePhysicalJointMotorInput, "world" | "joint">,
  ): AutoMovieEnginePhysics.IConfigurePhysicalJointMotorResult => {
  // The posture alone: the same PD without its feed-forward torque, which a
  // support cascade's posture rows track as motion (`solveXpbdSupportCascade`).
    const { commanded, posture } = command(input);
    const motors: AutoMovieEnginePhysics.IConfigurePhysicalJointMotorResult["motors"] = [];
    for (const [index, axis] of commanded.axes.entries()) {
      const declared: IConfigurePhysicalJointMotorAxis = axes[index]!;
    // A driven motor keeps both directions' bounds, so a solve that turns
    // its impulse against the PD's own demand, as the support cascade may,
    // still meets that direction's own strength; an undriven one has none.
      const active: boolean = axis.maximumTorque > 0;
      const forward: number = active ? declared.forward : 0;
      const reverse: number = active ? declared.reverse : 0;
      const target: number = posture?.[axis.axis] ?? axis.speed;
      motors.push({
        speed: axis.speed,
        damping: axis.damping,
        maximumTorque: forward,
        ...(reverse !== forward ? { reverseTorque: reverse } : {}),
        ...(target !== axis.speed ? { target } : {}),
      });
    }
    return {
      error: commanded.error,
      saturated: commanded.saturated,
      motors,
    };
  };
}
