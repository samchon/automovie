import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type { IAutoMovieQuaternion } from "@automovie/interface";

// ozz-animation 744eb9d99f606eda849acb0b1204f7a3dc20bca1
// src/animation/runtime/ik_two_bone_job.cc:300-328, WeightOutput.
// At exactly half a turn retain the sign chosen by the bend branch.
export function weightLimbRotation(
  rotation: IAutoMovieQuaternion,
  weight: number,
): IAutoMovieQuaternion {
  if (weight === 0) return Q.identity();
  const share: number = rotation.w < 0 ? -weight : weight;
  return Q.normalize({
    x: rotation.x * share,
    y: rotation.y * share,
    z: rotation.z * share,
    w: 1 - weight + rotation.w * share,
  });
}
