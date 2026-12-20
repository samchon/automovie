import { AutoMovieGeometryAffordanceAdmissionOperations } from "@automovie/geometry";
import type {
  IAutoMovieAffordance,
  IAutoMovieAffordanceTravelRange,
  IAutoMovieJoint,
  IAutoMovieJointCoupling,
  IAutoMovieJointRevolute,
} from "@automovie/interface";

import { AutoMovieGeometryKinematicsOperations as SharedKinematics } from "@automovie/geometry";
const couplingOf = SharedKinematics.couplingOf;

const affordanceTravelRange = AutoMovieGeometryAffordanceAdmissionOperations.affordanceTravelRange;

/*
 * An articulation affordance's joint, by the axis its kind moves about or
 * along in its own frame (`AutoMovieAffordanceKind`), with the engine's travel
 * range, its `follows` coupling and a hinge's limb.
 */
export function articulationJoint(
  affordance: IAutoMovieAffordance,
): IAutoMovieJoint {
  const coupling: IAutoMovieJointCoupling | undefined =
    affordance.follows === undefined
      ? undefined
      : couplingOf(affordance.follows);
  const extra: { coupling?: IAutoMovieJointCoupling } =
    coupling === undefined ? {} : { coupling };
  const travel: IAutoMovieAffordanceTravelRange.IResult =
    affordanceTravelRange(affordance);
  const limit: IAutoMovieJointRevolute["limit"] = {
    type: "range",
    min: travel.minimum ?? -Infinity,
    max: travel.maximum ?? Infinity,
  };
  if (affordance.kind === "slider")
    return { type: "prismatic", axis: { x: 1, y: 0, z: 0 }, limit, ...extra };
  if (
    affordance.kind === "button" ||
    affordance.kind === "pedal" ||
    affordance.kind === "trigger"
  )
    return { type: "prismatic", axis: { x: 0, y: -1, z: 0 }, limit, ...extra };
  if (travel.minimum === null && travel.maximum === null)
    return { type: "continuous", axis: { x: 0, y: 1, z: 0 }, ...extra };
  return {
    type: "revolute",
    axis: { x: 0, y: 1, z: 0 },
    limit,
    ...extra,
    ...(affordance.beam === undefined ? {} : { beam: { ...affordance.beam } }),
  };
}
