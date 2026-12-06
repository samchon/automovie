import type {
  IAutoMoviePhysicalJointMotorCommand,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareComponent } from "../physical-joint-targets/prepareComponent";
import type {
  IPhysicalJointMotorAxisTerms,
} from "./IPhysicalJointMotorAxisTerms";
import type {
  IPhysicalJointMotorCommandAxis,
} from "./IPhysicalJointMotorCommandAxis";
import type { IPhysicalJointMotorTerms } from "./IPhysicalJointMotorTerms";
import {
  prepareProjectPhysicalJointVelocity,
} from "./prepareProjectPhysicalJointVelocity";
import { inverse } from "../rotation/quaternion";
import { multiply } from "../rotation/quaternion";

export function preparePhysicalJointMotorTerms(
  prepared: Pick<IAutoMoviePhysicalJointMotorCommand.IInput, "joint" | "timestep">,
  includePosture: boolean,
): (
  input: Omit<IAutoMoviePhysicalJointMotorCommand.IInput, "joint" | "timestep">,
) => IPhysicalJointMotorTerms {
  const { joint, timestep } = prepared;
  const axes: readonly IPhysicalJointMotorCommandAxis[] = joint.axes.map(
    (axis): IPhysicalJointMotorCommandAxis => ({
      axis,
      read: prepareComponent(axis.axis),
      passive: axis.passiveDamping ?? 0,
      reverse: axis.reverseTorque ?? axis.maximumTorque,
    }),
  );
  const atX: number = joint.axes.findIndex((axis) => axis.axis === "x");
  const atY: number = joint.axes.findIndex((axis) => axis.axis === "y");
  const atZ: number = joint.axes.findIndex((axis) => axis.axis === "z");
  const project: ReturnType<typeof prepareProjectPhysicalJointVelocity> =
    prepareProjectPhysicalJointVelocity(joint.axes, timestep, joint.order);
  return (
    input: Omit<
      IAutoMoviePhysicalJointMotorCommand.IInput,
      "joint" | "timestep"
    >,
  ): IPhysicalJointMotorTerms => {
  /*
   * The bounded quaternion PD command of one joint for the solver's implicit
   * velocity motors.
   *
   * A per-axis positional motor measuring 2 asin(qi) while using the plain joint
   * axis as its Jacobian disagrees under compound rotations. The error is
   * therefore the geodesic rotation vector of target times inverse current, on
   * the short arc. Each axis drives an implicit velocity motor with damping d =
   * (c + k dt) strength-scaled plus passive damping and target speed (k e +
   * c_active w_target + f strength) / d_active+passive, the backward-Euler form
   * of PD with stiffness k = stiffness strength. With positive strength the
   * requested velocity is projected into the joint's limit box for the next
   * substep, read in its chart when it declares one, as the solver limits it. The
   * cap is the axis torque when any gain is active and zero otherwise. Saturation
   * is a demand forecast |d (speed - velocity)| > cap at the command's velocity,
   * before the substeps run.
   */
    const delta: IAutoMovieQuaternion = multiply(
      input.target,
      inverse(input.current),
    );
    const norm: number = Math.hypot(delta.x, delta.y, delta.z);
    const sign: number = delta.w < 0 ? -1 : 1;
    const scale: number =
    norm < 1e-12
      ? 2 * sign
      : (2 * Math.atan2(norm, Math.abs(delta.w)) * sign) / norm;
    const error: IAutoMovieVector3 = {
      x: delta.x * scale,
      y: delta.y * scale,
      z: delta.z * scale,
    };

    const withPosture: boolean = includePosture && input.feedForward !== undefined;
    const terms: readonly IPhysicalJointMotorAxisTerms[] = axes.map(
    ({ axis, read, passive }): IPhysicalJointMotorAxisTerms => {
      const k: number =
        axis.stiffness * input.strength * (input.stiffnessScale ?? 1);
      const active: number =
        axis.damping * input.strength * (input.dampingScale ?? 1);
      const implicitStep: number = k * timestep;
      const implicit: number = active + implicitStep;
      const divisor: number = implicit + passive;
      const angularError: number = read(error);
      const numerator: number =
        k * angularError + implicit * read(input.targetVelocity);
      const feed: number =
        (input.feedForward ? (read(input.feedForward) ?? 0) : 0) *
        input.strength;
      return {
        active: k,
        damping: active + passive + implicitStep,
        error: angularError,
        speed: divisor > 0 ? (numerator + feed) / divisor : 0,
        posture: withPosture && divisor > 0 ? numerator / divisor : 0,
      };
    },
  );
    function velocity(key: "speed" | "posture"): IAutoMovieVector3 {
      const requested: IAutoMovieVector3 = {
        x: terms[atX]?.[key] ?? 0,
        y: terms[atY]?.[key] ?? 0,
        z: terms[atZ]?.[key] ?? 0,
      };
      return input.strength > 0
        ? project(input.current, requested)
        : requested;
    }
    const requested: IAutoMovieVector3 = velocity("speed");
    const output: IAutoMoviePhysicalJointMotorCommand.IOutput = {
      axes: [],
      error: 0,
      saturated: [],
    };
    for (const [index, { axis, read, reverse }] of axes.entries()) {
      const term: IPhysicalJointMotorAxisTerms = terms[index]!;
      const { damping } = term;
      const speed: number = read(requested);
    // The torque this step drives toward one end of the axis; a joint whose
    // two directions differ in strength is bounded by that direction's.
      const demand: number = damping * (speed - read(input.velocity));
      const bound: number = demand < 0 ? reverse : axis.maximumTorque;
      const maximumTorque: number = term.active + damping > 0 ? bound : 0;
      output.axes.push({ axis: axis.axis, speed, damping, maximumTorque });
      output.error += term.error ** 2;
      if (Math.abs(demand) > bound) output.saturated.push(axis.axis);
    }
    output.error = Math.sqrt(output.error);
    return {
    commanded: output,
    posture:
      withPosture
        ? velocity("posture")
        : undefined,
  };
  };
}
