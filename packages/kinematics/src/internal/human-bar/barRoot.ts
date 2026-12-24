import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieResolvedBones,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IBarGrip } from "./IBarGrip";

// ozz-animation 744eb9d9 src/animation/runtime/ik_two_bone_job.cc:190-222,
// test/animation/runtime/ik_two_bone_job_tests.cc:848-898. The preferred
// elbow fixes the shoulder-to-wrist chord. Centre the shoulders between
// the wrists in body X, then project each chord into its sagittal plane.
// Take the higher proposed root and check both arms in the displayed fit.
export function barRoot(
  root: Frame,
  bones: IAutoMovieResolvedBones,
  grips: readonly IBarGrip[],
): Frame | undefined {
  const inverse = Q.inverse(root.rotation);
  const arms = [];
  for (const { side, wrist } of grips) {
    const start = bones[Index[`${side}UpperArm`]];
    const end = bones[Index[`${side}Hand`]];
    if (!start || !end) return undefined;
    const offset: Vector = V.subtract(
      Q.rotateVector(inverse, V.subtract(wrist.position, root.position)),
      start.worldPosition,
    );
    const ray: Vector = V.subtract(end.worldPosition, start.worldPosition);
    arms.push({ offset, ray });
  }
  const x: number = (arms[0]!.offset.x + arms[1]!.offset.x) / 2;
  let y: number = -Infinity;
  let z: number = 0;
  for (const { offset, ray } of arms) {
    const reach: number = V.length(ray);
    const lateral: number = Math.abs(offset.x - x);
    const sagittal: number = Math.hypot(ray.y, ray.z);
    if (!(reach > lateral && sagittal > 0)) return undefined;
    const depth: number = Math.sqrt(reach - lateral) *
      (Math.sqrt(reach) *
      Math.sqrt(1 + lateral / reach));
    y = Math.max(y, offset.y - depth * (ray.y / sagittal));
    z += (offset.z - depth * (ray.z / sagittal)) / arms.length;
  }
  const position: Vector = V.add(
    root.position,
    Q.rotateVector(root.rotation, { x, y, z }),
  );
  return V.length(position) <= Number.MAX_VALUE
    ? { position, rotation: root.rotation }
    : undefined;
}
