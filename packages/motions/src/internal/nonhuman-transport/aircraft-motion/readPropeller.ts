import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreKinematics,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieEntity,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieMotionAircraft } from "../../../primitives/entity/aircraft/AutoMovieMotionAircraft";

/**
 * Read the sign that turns a propeller clockwise as seen from the cockpit.
 *
 * The propeller must be a free continuous joint whose axis lies along the
 * body's forward `Z` at rest. A positive travel turns it clockwise seen from
 * behind its axis, so the sign is +1 for an axis along `+Z` and −1 along `−Z`.
 *
 * @param entity The aircraft, `+Z` forward.
 * @param propeller The link that carries the blades.
 * @returns The travel's sign, or the binding's refusal.
 */
export function readPropeller<Link extends string>(
  entity: IAutoMovieEntity<Link>,
  propeller: Link,
): number | AutoMovieMotionAircraft.IPropellerError {
  const joint = entity.rig.bones.find(({ bone }) => bone === propeller)?.joint;
  if (
    joint?.type !== "continuous" ||
    joint.coupling !== undefined ||
    joint.interlock !== undefined
  )
    return {
      domain: "constraint",
      kind: "type",
      severity: "error",
      cause: "propellerBinding",
      axis: "propeller",
      path: "$input.propeller",
      value: propeller,
      feasible: null,
      expected: "an independent continuous joint",
      reason: "The propeller requires an independent continuous joint.",
      fix: "Name a free continuous propeller joint turning about the body's +Z.",
    };
  const rig = AutoMovieCoreKinematics.prepareArticulatedRig(entity.rig);
  const rest: IAutoMovieTransform = rig.demand([propeller]).read()[
    rig.bones.indexOf(propeller)
  ]!;
  const axis: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    rest.rotation,
    AutoMovieCoreVector3.normalize(joint.axis),
  );
  const error: number =
    (Math.atan2(Math.hypot(axis.x, axis.y), Math.abs(axis.z)) * 180) / Math.PI;
  if (error > AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE)
    return {
      domain: "constraint",
      kind: "range",
      severity: "error",
      cause: "propellerBinding",
      axis: "propeller",
      path: "$input.propeller",
      value: error,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE,
        unit: "deg",
      },
      expected: "the joint axis along the body's forward axis",
      reason: "The propeller's joint axis leaves the body's forward axis.",
      fix: "Turn the propeller joint about the body's +Z at rest.",
    };
  return axis.z < 0 ? -1 : 1;
}
