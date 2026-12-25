import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { atan2Binary64 } from "../binary64/binary64Operations";
import * as V from "../vectors/vector3";
import * as Q from "./quaternion";
import { RAD2DEG } from "./quaternion/RAD2DEG";
import { axisAngle } from "./quaternion/axisAngle";
import { shortestArcBetween } from "./shortestArcBetween";

// ozz-animation 744eb9d99f606eda849acb0b1204f7a3dc20bca1
// src/animation/runtime/ik_two_bone_job.cc:215-297 and ik_aim_job.cc:114-173.
// Once the two rays agree only a rotation about the target ray remains.
// ik-geo a3a1675e1f01ad6f8f15f2cc787fa01472082a11, matlab/+subproblem/sp_1.m:21-27
// gives the signed angle between the two transverse normals.
/**
 * @reference [ozz-animation](https://github.com/guillaumeblanc/ozz-animation): the aim
 * and the pole of its two solvers
 * @reference [IK-Geo](https://github.com/rpiRobotics/ik-geo): the subproblem
 */
export function aimPlane(
  ray: IAutoMovieVector3,
  normal: IAutoMovieVector3,
  direction: IAutoMovieVector3,
  desired: IAutoMovieVector3,
  twistRadians: number,
): IAutoMovieQuaternion {
  const aim: IAutoMovieQuaternion = shortestArcBetween(ray, direction);
  const aligned: IAutoMovieVector3 = Q.rotateVector(aim, normal);
  const roll: number = atan2Binary64(
    V.dot(V.cross(direction, aligned), desired),
    V.dot(aligned, desired),
  );
  return Q.multiply(axisAngle(direction, (roll + twistRadians) * RAD2DEG), aim);
}
