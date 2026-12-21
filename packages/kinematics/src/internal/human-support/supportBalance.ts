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
  guide?: { residual: number[]; feet: readonly Vector[] },
  interior?: { margin: number; residual: number[] },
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
  // Aim inside the polygon during load transfer. A scalar distance to
  // the nearest edge alone stops driving the solve just outside it.
  if (guide) {
    const contacts = guide.feet.length === 2 ? guide.feet : points;
    let x = 0, z = 0;
    for (const p of contacts) { x += p.x; z += p.z; }
    guide.residual.push(centre.x - x / contacts.length, centre.z - z / contacts.length);
  }
  const hull = Geometry.prepareConvexHull2D()(points);
  if (interior && hull.length >= 3) {
    const distance = Geometry.prepareNearestHullEdge(hull)(centre).distance;
    const inside = Geometry.preparePointInHull(hull)(centre);
    interior.residual.push(Math.max(0, interior.margin + (inside ? -distance : distance)));
    return inside ? 0 : distance;
  }
  if (interior) interior.residual.push(0);
  return Geometry.preparePointHullDistance(hull)(centre);
}
