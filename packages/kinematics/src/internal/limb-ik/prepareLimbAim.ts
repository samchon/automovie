import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRotationOperations as R,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ILimbAim } from "./ILimbAim";
import type { ILimbAimer } from "./ILimbAimer";
import type { ILimbFailure } from "./ILimbFailure";
import type { ILimbTarget } from "./ILimbTarget";
import { weightLimbRotation } from "./weightLimbRotation";

// Single joint correction for a hand-held ray or an ankle's up axis.
// ozz-animation 744eb9d99f606eda849acb0b1204f7a3dc20bca1,
// src/animation/runtime/ik_aim_job.cc:51-171, samples/foot_ik/sample_foot_ik.cc:385-421,
// test/animation/runtime/ik_aim_job_tests.cc:309-409. A ray additionally
// requires a nonnegative distance from the offset to the intersection.
export function prepareLimbAim(
  forward: IAutoMovieVector3,
  up: IAutoMovieVector3,
  offset: IAutoMovieVector3,
): ILimbAimer | ILimbFailure {
  const axis: IAutoMovieVector3 = V.normalize(forward);
  const reference: IAutoMovieVector3 = V.normalize(up);
  if (!(V.length(axis) > 0)) return { success: false, type: "direction" };
  if (!(V.length(reference) > 0)) return { success: false, type: "pole" };
  const origin: IAutoMovieVector3 = V.copy(offset);
  const along: number = V.dot(origin, axis);
  const lateral: number = V.length(V.cross(origin, axis));
  function solve(target: ILimbTarget): ILimbAim | ILimbFailure {
    if (!(target.weight >= 0 && target.weight <= 1))
      return { success: false, type: "range" };
    const distance: number = V.length(target.point);
    if (distance === 0) return { success: false, type: "direction" };
    if (lateral > distance) return { success: false, type: "ray" };
    const projected: number = lateral === 0
      ? distance
      : Math.sqrt(distance - lateral) * (Math.sqrt(distance) * Math.sqrt(1 + lateral / distance));
    const rayDistance: number = projected - along;
    if (rayDistance < 0) return { success: false, type: "ray" };
    if (!(rayDistance <=
      Number.MAX_VALUE))
      return { success: false, type: "uncertain" };
    const ray: IAutoMovieVector3 = V.addScaled(origin, axis, rayDistance);
    const direction: IAutoMovieVector3 = V.normalize(target.point);
    const normal: IAutoMovieVector3 = V.normalize(
      V.cross(V.normalize(ray), reference),
    );
    const desired: IAutoMovieVector3 = V.normalize(
      V.cross(direction, V.normalize(target.pole)),
    );
    if (!(V.length(normal) > 0 && V.length(desired) > 0))
      return { success: false, type: "pole" };
    const rotation: IAutoMovieQuaternion = weightLimbRotation(
      R.aimPlane(ray, normal, direction, desired, target.twistRadians),
      target.weight,
    );
    const positionError: number = V.distance(
      Q.rotateVector(rotation, ray),
      target.point,
    );
    if (!(positionError <=
      Number.MAX_VALUE))
      return { success: false, type: "uncertain" };
    return { success: true, rotation, rayDistance, positionError };
  }
  return { success: true, solve };
}
