import {
  AutoMovieGeometryKinematicsOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieJoint,
  IAutoMovieJointCoupling,
} from "@automovie/interface";

import type { IArticulatedJoint } from "./IArticulatedJoint";
import { articulatedRange } from "./articulatedRange";
import { copyCoupling } from "./copyCoupling";
import { rotationLimit } from "./rotationLimit";

const normalizeClinicalJointAxes = AutoMovieGeometryKinematicsOperations.normalizeClinicalJointAxes;
const lengthVector3 = AutoMovieGeometryVector3.length;
const scale = AutoMovieGeometryVector3.scale;

/**
 * Copy and admit a declared joint: unit axes, ordered ranges, coupling tables
 * with strictly increasing leaders and, when reversible, an invertible map.
 */
export function prepareArticulatedJoint(
  joint: IAutoMovieJoint,
  label: string,
): IArticulatedJoint {
  if (joint.type === "fixed") return { type: "fixed" };
  if (joint.type === "spherical")
    return {
      type: "spherical",
      axes: normalizeClinicalJointAxes(
        {
          flexion: { ...joint.axes.flexion },
          abduction: { ...joint.axes.abduction },
          twist: { ...joint.axes.twist },
          ...(joint.axes.twistPlacement === undefined
            ? {}
            : { twistPlacement: joint.axes.twistPlacement }),
          ...(joint.axes.rotationOrder === undefined
            ? {}
            : { rotationOrder: joint.axes.rotationOrder }),
        },
        `${label}.axes`,
        RangeError,
      ),
      limit: rotationLimit(joint.limit),
      locked: [...(joint.locked ?? [])],
    };
  const length: number = lengthVector3(joint.axis);
  if (length === 0)
    throw new RangeError(`Articulated ${label} needs a nonzero axis`);
  const coupling: IAutoMovieJointCoupling | null =
    joint.coupling === undefined ? null : copyCoupling(joint.coupling, label);
  return {
    type: joint.type,
    axis: scale(joint.axis, 1 / length),
    limit: joint.type === "continuous" ? null : articulatedRange(joint.limit),
    coupling,
    interlock:
      joint.interlock === undefined
        ? null
        : {
            by: joint.interlock.by,
            free: { type: "range", ...articulatedRange(joint.interlock.free) },
          },
  };
}
