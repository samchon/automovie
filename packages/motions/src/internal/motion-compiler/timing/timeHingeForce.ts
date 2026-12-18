import {
  AutoMovieCorePhysicalBalance,
  AutoMovieCoreQuaternion,
} from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanGripSwing,
  IAutoMovieMotionHumanOperateMechanismHinge,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";

/**
 * Time the shortest swing of a loaded hinge the hand's force allows.
 *
 * Dry friction opposes the swing by a constant torque, as Jolt Physics bounds
 * it (`HingeConstraint::SolveVelocityConstraint`, 7f019b73, MIT). The peak
 * torque of a minimum-jerk swing is that friction plus the inertia times the
 * peak acceleration.
 *
 * @param angle The swing, degrees.
 * @param radius The hand's distance from the hinge line, metres.
 */
export function timeHingeForce(
  angle: number,
  { inertia, frictionTorque, maxForce }: NonNullable<
    IAutoMovieMotionHumanGripSwing["load"]
  >,
  radius: number,
  filmTime: number,
): IAutoMovieResult<number, IAutoMovieMotionError, null> {
  const load: IAutoMovieMotionHumanOperateMechanismHinge.ILoad = {
    inertia,
    frictionTorque,
    maxForce,
  };
  if (!(inertia > 0 && frictionTorque >= 0 && maxForce > 0))
    return refuseHumanMotion({
      kind: "parameter",
      axis: "mechanism.load",
      value: load,
      reason: "hinge inertia and maximum hand force must be positive and friction torque must be nonnegative",
      fix: "give the moving assembly's inertia and friction torque and a positive hand force budget",
    }, filmTime);
  if (angle === 0) return { success: true, value: 0 };
  if (!(radius > 0))
    return refuseHumanMotion({
      kind: "affordance",
      axis: "target",
      value: radius,
      reason: "a hand on the hinge axis cannot apply torque to the leaf",
      fix: "name a contact away from the hinge axis",
    }, filmTime);
  const breakaway: number = frictionTorque / radius;
  if (maxForce <= breakaway)
    return refuseHumanMotion({
      kind: "parameter",
      axis: "mechanism.load.maxForce",
      value: maxForce,
      feasible: {
        kind: "range",
        minimum: breakaway,
        maximum: null,
        unit: "N",
        open: "minimum",
      },
      reason: `a ${radius} m lever needs more than ${breakaway} N to turn this hinge`,
      fix: "increase the available force or use a contact farther from the hinge axis",
    }, filmTime);
  const acceleration: number = ((maxForce - breakaway) * radius) / inertia;
  return {
    success: true,
    value: Math.sqrt(
      (AutoMovieCorePhysicalBalance.MINIMUM_JERK *
        Math.abs(angle) * AutoMovieCoreQuaternion.DEG2RAD) /
        acceleration,
    ),
  };
}
