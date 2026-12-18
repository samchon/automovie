import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreKinematics,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieArticulatedRig,
  IAutoMovieArticulatedRigReader,
  IAutoMovieEntity,
  IAutoMovieErrorLocation,
  IAutoMovieJoint,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { refuseMovement } from "../refuseMovement";
import type { IMovementRig } from "./IMovementRig";

/**
 * Prepare the admission of a moved entity's joints.
 *
 * One forward kinematics serves every rig, as MuJoCo's hinge and slide joints
 * read one tree (`mj_kinematics`). It is `AutoMovieCoreKinematics`'.
 */
export function prepareMovementRig(
  entity: IAutoMovieEntity<string> | undefined,
  location: IAutoMovieErrorLocation,
): IMovementRig {
  const bones: Map<string, IAutoMovieArticulatedRig.IBone<string>> = new Map(
    (entity?.rig.bones ?? []).map((bone) => [bone.bone, bone]),
  );
  const reader: IAutoMovieArticulatedRigReader<string> | undefined =
    entity === undefined
      ? undefined
      : AutoMovieCoreKinematics.prepareArticulatedRig(entity.rig);
  const rest = (link: string): IAutoMovieTransform =>
    reader!.demand([link]).read()[reader!.bones.indexOf(link)]!;
  const joint: IMovementRig["joint"] = (link, types, path, free = false) => {
    const found: IAutoMovieJoint | undefined = bones.get(link)?.joint;
    if (
      found !== undefined &&
      found.type !== "fixed" &&
      found.type !== "spherical" &&
      types.some((type): boolean => type === found.type) &&
      !(free && (found.coupling !== undefined || found.interlock !== undefined))
    )
      return { success: true, value: found as never };
    return refuseMovement(
      {
        kind: "type",
        path,
        value: link,
        expected: `${free ? "a free " : "a "}${types.join(", ")} link`,
        reason:
          found === undefined
            ? `The rig has no link ${link}.`
            : `The ${found.type} link ${link} cannot take this travel.`,
        fix: free
          ? "Name a link of that joint type without a coupling or interlock."
          : "Name a link of that joint type.",
        location,
      },
      null,
    );
  };
  return {
    reader,
    bones,
    location,
    joint,
    rest,
    sign: (link, direction, path) => {
      const admitted = joint(link, ["continuous"], path, true);
      if (!admitted.success) return admitted;
      const axis: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
        rest(link).rotation,
        AutoMovieCoreVector3.normalize(admitted.value.axis),
      );
      const along: number = AutoMovieCoreVector3.dot(axis, direction);
      const across: number =
        Math.atan2(
          AutoMovieCoreVector3.length(
            AutoMovieCoreVector3.cross(axis, direction),
          ),
          Math.abs(along),
        ) / AutoMovieCoreQuaternion.DEG2RAD;
      if (across <= AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE)
        return { success: true, value: along < 0 ? -1 : 1 };
      return refuseMovement(
        {
          kind: "range",
          path,
          value: across,
          feasible: {
            kind: "range",
            minimum: 0,
            maximum: AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE,
            unit: "deg",
          },
          expected: "the joint's axis along the declared body direction",
          reason: `The axis of ${link} leaves the declared direction.`,
          fix: "Turn the joint about that direction at rest.",
          location,
        },
        null,
      );
    },
  };
}
