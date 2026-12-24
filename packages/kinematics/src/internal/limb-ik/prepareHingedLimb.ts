import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRotationOperations as R,
  AutoMovieGeometryTwoBoneReachOperations as Triangle,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ILimbCandidate } from "./ILimbCandidate";
import type { ILimbFailure } from "./ILimbFailure";
import type { ILimbHinge } from "./ILimbHinge";
import type { ILimbPlacement } from "./ILimbPlacement";
import type { ILimbTarget } from "./ILimbTarget";
import { measureLimb } from "./measureLimb";

// ik-geo a3a1675e1f01ad6f8f15f2cc787fa01472082a11, matlab/+subproblem/
// sp_3.m:1-27 and sp_4.m:26-50, tested in +subproblem_setups/sp_3.m:3-32.
// In ||R(axis,angle) second + first|| the axial component is constant.
// The perpendicular components form a triangle, even for an oblique hinge.
export function prepareHingedLimb(
  first: IAutoMovieVector3,
  second: IAutoMovieVector3,
  hinge: ILimbHinge,
): ILimbPlacement | ILimbFailure {
  const { minimum: low, maximum: high, branch } = hinge;
  if (!(low >= -Math.PI && low <= 0 && high >= 0 && high <= Math.PI))
    return { success: false, type: "range" };
  const axis: IAutoMovieVector3 = V.normalize(hinge.axis);
  const u: IAutoMovieVector3 = V.cross(axis, first);
  const v: IAutoMovieVector3 = V.cross(axis, second);
  const a: number = V.length(u);
  const b: number = V.length(v);
  if (!(a > 0 && b > 0)) return { success: false, type: "hinge" };
  const firstAxial: number = V.dot(axis, first);
  const secondAxial: number = V.dot(axis, second);
  const axial: number = Math.abs(firstAxial + secondAxial);
  const minimum: number = Math.hypot(axial, a - b);
  const maximum: number = Math.hypot(axial, a + b);
  if (!(minimum < maximum && maximum <= Number.MAX_VALUE))
    return { success: false, type: "uncertain" };
  const triangular: ReturnType<typeof Triangle.prepareSolveTwoBoneIK> = Triangle.prepareSolveTwoBoneIK(
    a,
    b,
  );
  const from: IAutoMovieVector3 = V.normalize(u);
  const to: IAutoMovieVector3 = V.normalize(v);
  const entry: number = Math.atan2(
    V.dot(axis, V.cross(from, to)),
    V.dot(from, to),
  );
  const bend: ReturnType<typeof Q.prepareAxisAngle> = Q.prepareAxisAngle(axis);
  const flat: boolean = firstAxial === 0 && secondAxial === 0;
  const reference: IAutoMovieVector3 = V.scale(axis, -branch);
  const centre: number = (low + high) / 2;
  function place(
    target: ILimbTarget,
    distance: number,
    direction: IAutoMovieVector3,
    normal: IAutoMovieVector3,
    reachError: number,
  ): ILimbCandidate | ILimbFailure {
    // Factor d²-h² before taking the square root. The two extreme distances
    // have known bends and avoid a rounded cosine just inside the interval.
    let turn: number;
    if (distance <= minimum) turn = Math.PI;
    else if (distance >= maximum) turn = 0;
    else {
      const radius: number = axial === 0
        ? distance
        : Math.sqrt(distance - axial) * (Math.sqrt(distance) * Math.sqrt(1 + axial / distance));
      turn = (180 - triangular(radius).bend) * Q.DEG2RAD;
    }
    const requested: number = branch * turn - entry;
    const angle: number = Math.abs(requested - centre) <= Math.PI
      ? requested
      : requested - 2 * Math.PI * Math.round((requested - centre) / (2 * Math.PI));
    const applied: number = Math.max(low, Math.min(high, angle));
    const hingeDegrees = applied * R.RAD2DEG;
    const elbow: IAutoMovieQuaternion = bend(hingeDegrees);
    const ray: IAutoMovieVector3 = V.add(first, Q.rotateVector(elbow, second));
    if (!(V.length(ray) > 0)) return { success: false, type: "direction" };
    // At either planar limit the elbow line loses its direction. The
    // requested branch supplies the limiting plane without a new world axis.
    const current: IAutoMovieVector3 = flat && (applied === angle || Math.sin(entry + applied) === 0)
      ? reference
      : V.normalize(V.cross(V.normalize(ray), V.normalize(first)));
    if (!(V.length(current) > 0)) return { success: false, type: "pole" };
    const root: IAutoMovieQuaternion = R.aimPlane(
      ray,
      current,
      direction,
      normal,
      target.twistRadians,
    );
    const measured = measureLimb(
      first,
      second,
      root,
      elbow,
      target,
      reachError,
      applied !== angle,
    );
    return measured.success && target.weight === 1
      ? { ...measured, hingeDegrees }
      : measured;
  }
  return { success: true, minimum, maximum, place };
}
