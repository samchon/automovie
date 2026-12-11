import {
  AutoMovieEnginePhysicalBalance,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type { IAutoMovieMotionHumanOperateMechanismHinge } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../../law/AutoMovieMotionHumanRefusal";
import type { IPart } from "./IPart";

/**
 * The shortest rest-to-rest minimum-jerk stroke under the hand's torque limit.
 * Jolt Physics, `7f019b736a52c6ab2585583d588308cd50615292`,
 * `HingeConstraint::SolveVelocityConstraint` bounds dry hinge friction by a
 * constant torque. On this monotone fixed-axis stroke it always opposes travel.
 * The peak drive torque is that friction plus inertia times peak acceleration.
 */
export function hingeStrokeDuration(
  mechanism: IAutoMovieMotionHumanOperateMechanismHinge,
  load: IAutoMovieMotionHumanOperateMechanismHinge.ILoad,
  part: IPart | undefined,
  radius: number,
): number {
  if (mechanism.hinge !== undefined || part?.line === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "kind.load",
      value: mechanism.at,
      reason: "a force-limited stroke needs the prop's own hinge and a contact that moves with it",
      fix: "use a handle on a native hinge and omit the explicit hinge point",
    });
  const { inertia, frictionTorque, maxForce }: IAutoMovieMotionHumanOperateMechanismHinge.ILoad = load;
  if (inertia <= 0 || frictionTorque < 0 || maxForce <= 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "kind.load",
      value: load,
      reason: "hinge inertia and maximum hand force must be positive and friction torque must be nonnegative",
      fix: "give the moving assembly's inertia and friction torque and a positive hand force budget",
    });
  if (mechanism.swing === 0) return 0;
  if (radius <= 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "kind.at",
      value: mechanism.at,
      reason: "a hand on the hinge axis cannot apply torque to the leaf",
      fix: "name a contact away from the hinge axis",
    });
  const breakawayForce: number = frictionTorque / radius;
  if (maxForce <= breakawayForce)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "kind.load.maxForce",
      value: maxForce,
      feasible: {
        kind: "range",
        minimum: breakawayForce,
        maximum: null,
        unit: "N",
        open: "minimum",
      },
      reason: `a ${radius} m lever needs more than ${breakawayForce} N to turn this hinge`,
      fix: "increase the available force or use a contact farther from the hinge axis",
    });
  const travel: number = Math.abs(mechanism.swing) * AutoMovieEngineQuaternion.DEG2RAD;
  const acceleration: number = ((maxForce - breakawayForce) * radius) / inertia;
  return Math.sqrt(
    (AutoMovieEnginePhysicalBalance.MINIMUM_JERK * travel) / acceleration,
  );
}
