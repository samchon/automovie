import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryMath as Geometry,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IRig } from "../performance/retainedRigs";

// Pinocchio b4a22836a550 include/pinocchio/src/algorithm/center-of-mass.hxx:146-199,
// unittest/com.cpp:34-66. Accumulate moments after the fitted limbs have moved.
export function supportBalance(
  rig: IRig, root: IAutoMovieRigidTransform, bones: IAutoMovieResolvedBones, points: readonly Vector[],
): number | undefined {
  const profile = rig.segments ?? rig.profile;
  if (!points.length || !profile?.segments.length || !(profile.mass > 0)) return undefined;
  let sum: Vector = { x: 0, y: 0, z: 0 };
  for (const segment of profile.segments) {
    if (!Object.hasOwn(Index, segment.bone)) return undefined;
    const bone = bones[Index[segment.bone as Bone]];
    if (!bone) return undefined;
    const point = Rigid.preparePoint(Rigid.bone(bone))(segment.centerOfMass);
    sum = V.addScaled(sum, point, segment.mass);
  }
  const centre = Rigid.preparePoint(root)(V.scale(sum, 1 / profile.mass));
  if (!(V.length(centre) <= Number.MAX_VALUE)) return undefined;
  return Geometry.preparePointHullDistance(Geometry.prepareConvexHull2D()(points))(centre);
}
