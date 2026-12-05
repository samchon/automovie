import type {
  IAutoMovieAngleRange,
  IAutoMovieJoint,
  IAutoMovieJointCoupling,
  IAutoMovieJointLimitClinical,
  IAutoMovieJointLimitRange,
  IAutoMovieJointLimitRotation,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { normalizeClinicalJointAxes } from "../kinematics/joint-axes/normalizeClinicalJointAxes";
import type { IArticulatedJoint } from "./IArticulatedJoint";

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
  const length: number = AutoMovieEngineVector3.length(joint.axis);
  if (length === 0)
    throw new RangeError(`Articulated ${label} needs a nonzero axis`);
  const coupling: IAutoMovieJointCoupling | null =
    joint.coupling === undefined ? null : copyCoupling(joint.coupling, label);
  return {
    type: joint.type,
    axis: AutoMovieEngineVector3.scale(joint.axis, 1 / length),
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

/** Copy a spherical limit, admitting each of its intervals. */
function rotationLimit(
  limit: IAutoMovieJointLimitRotation,
): IAutoMovieJointLimitRotation {
  if (limit.type === "free") return { type: "free" };
  if (limit.type === "cone") {
    if (limit.swing < 0 || limit.swing > 180)
      throw new RangeError("A cone limit's swing lies in [0, 180] degrees");
    const twist: IAutoMovieAngleRange = articulatedRange({
      type: "range",
      ...limit.twist,
    })!;
    return { type: "cone", swing: limit.swing, twist };
  }
  if (limit.type === "swing-twist")
    return {
      type: "swing-twist",
      limit: {
        twist: articulatedRange({ type: "range", ...limit.limit.twist })!,
        ...(limit.limit.reach === undefined
          ? {}
          : { reach: limit.limit.reach }),
      },
    };
  const c: IAutoMovieJointLimitClinical["constraint"] = limit.constraint;
  return {
    type: "clinical",
    constraint: {
      ...c,
      flexion:
        c.flexion === null
          ? null
          : articulatedRange({ type: "range", ...c.flexion }),
      abduction:
        c.abduction === null
          ? null
          : articulatedRange({ type: "range", ...c.abduction }),
      twist:
        c.twist === null
          ? null
          : articulatedRange({ type: "range", ...c.twist }),
    },
  };
}

/** Copy a coupling, refusing one that cannot be read or reversed. */
function copyCoupling(
  coupling: IAutoMovieJointCoupling,
  label: string,
): IAutoMovieJointCoupling {
  if (coupling.type === "ratio") {
    if (coupling.reversible === true && coupling.ratio === 0)
      throw new RangeError(`Articulated ${label} reverses a zero ratio`);
    return { ...coupling };
  }
  if (coupling.type === "crankSlider") {
    if (coupling.crank <= 0)
      throw new RangeError(`Articulated ${label} needs a positive crank`);
    if (coupling.rod <= coupling.crank + Math.abs(coupling.offset ?? 0))
      throw new RangeError(
        `Articulated ${label} needs a rod longer than its crank and offset`,
      );
    return { ...coupling };
  }
  if (coupling.points.length < 2)
    throw new RangeError(`Articulated ${label} needs two table points`);
  for (let i: number = 1; i < coupling.points.length; i++) {
    if (coupling.points[i]!.leader <= coupling.points[i - 1]!.leader)
      throw new RangeError(`Articulated ${label} table leaders must increase`);
    if (coupling.reversible === true) {
      const rising: boolean =
        coupling.points[1]!.follower > coupling.points[0]!.follower;
      const step: number =
        coupling.points[i]!.follower - coupling.points[i - 1]!.follower;
      if (step === 0 || step > 0 !== rising)
        throw new RangeError(
          `Articulated ${label} reverses a table that is not strictly monotone`,
        );
    }
  }
  return {
    ...coupling,
    points: coupling.points.map(
      (
        point: IAutoMovieJointCoupling.IPoint,
      ): IAutoMovieJointCoupling.IPoint => ({
        ...point,
      }),
    ),
  };
}

/**
 * Copy an ordered interval; either end may be infinite.
 */
function articulatedRange(
  raw: IAutoMovieJointLimitRange,
): IAutoMovieAngleRange {
  if (raw.min > raw.max)
    throw new RangeError("Articulated limits need ordered endpoints");
  return { min: raw.min, max: raw.max };
}
