import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryPhysics as Geometry,
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryJointRomOperations as Rom,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedBones as Bones,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IRig } from "../performance/retainedRigs";

// A raised knee bears at its measured skin site. A floor knee rests on the
// exterior of its shank. Keep the site's anterior direction and select the
// supporting feature of the measured lower-leg solids in the bone frame.
// Geometry's modelSolidCore gives the vertices and rounding of each shape.
// As in prepareReadShapeSupport, a rounded core adds its radius along the
// unit direction. Retain all touching vertices for a segment or flat face.
// See preparePhysicalShapeSupport.test.ts and physicalShapeBounds.test.ts
// for the corresponding world support and posed minimum across shape kinds.
export function prepareStanceShin(rig: IRig, site: string, tucked = false) {
  const knee = rig.sites.get(site);
  if (!knee || !((site === "kneeLeft" && knee.bone === "leftLowerLeg") ||
      (site === "kneeRight" &&
        knee.bone === "rightLowerLeg"))) return undefined;
  const { bone, frame } = knee;
  const shapes = (rig.geometry ?? rig.segments ?? rig.profile)?.segments.find(
    (s) => s.bone === bone,
  )?.shapes;
  if (!shapes?.length) return undefined;
  const cores = shapes.map((shape) => Geometry.modelSolidCore(shape));
  let rotation = frame.rotation;
  let flexion;
  if (tucked) {
    const side = bone === "leftLowerLeg" ? "left" : "right";
    const ankle = rig.skeleton?.bones.find((b) => b.bone === side + "Foot");
    const toes = rig.skeleton?.bones.find((b) => b.bone === side + "Toes");
    const tip = rig.sites.get(side === "left" ? "toeLeft" : "toeRight");
    if (!ankle || !toes || tip?.bone !== toes.bone) return undefined;
    const toe = Rom.readJointRomConstraint(
      toes.bone,
      toes.constraint,
    )?.flexion?.max;
    if (toe === undefined) return undefined;
    const pitch = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 });
    // A flat toe puts the ankle h above ground. With the forefoot
    // tucked to its flexion limit, incline the shank from vertical until
    // its nearest rounded vertex touches: dy cos(t) - dz sin(t) = r - h.
    const foot = V.add(
      Q.rotateVector(pitch(toe), toes.rest.translation),
      tip.frame.position,
    );
    let tilt = Math.PI;
    for (const core of cores) for (const centre of core.points) {
      const { y, z } = V.subtract(centre, ankle.rest.translation);
      const ratio = (core.radius + foot.y) / Math.hypot(y, z);
      if (ratio <= -1) continue;
      if (!(ratio < 1)) return undefined;
      tilt = Math.min(tilt, Math.acos(ratio) - Math.atan2(z, y));
    }
    if (!(tilt > 0 && tilt < Math.PI)) return undefined;
    const kneeAngle = tilt / Q.DEG2RAD;
    rotation = pitch(180 - kneeAngle);
    flexion = { side, knee: kneeAngle, ankle: kneeAngle - toe, toe,
      offset: V.add(Q.rotateVector(pitch(kneeAngle), ankle.rest.translation), foot) };
  }
  const axis = Q.rotateVector(rotation, { x: 0, y: 1, z: 0 });
  const low: ((carrier: Frame) => number)[] = [];
  const points: { point: Vector; depth: number }[] = [];
  let reach = 0;
  let depth = -Infinity;
  for (const [index, shape] of shapes.entries()) {
    const core = cores[index]!;
    if (!core.points.length || !(core.radius >= 0 &&
      core.radius < Infinity))
      return undefined;
    for (const centre of core.points) {
      const point = V.addScaled(centre, axis, core.radius);
      const extent = V.dot(point, axis);
      points.push({ point, depth: extent });
      depth = Math.max(depth, extent);
      reach = Math.max(reach, V.length(centre) + core.radius);
    }
    low.push(Geometry.preparePhysicalShapeBoundsLowest(shape));
  }
  const first = points.find((p) => p.depth === depth);
  if (!first || !Number.isFinite(reach) || !Number.isFinite(depth))
    return undefined;
  const local = { position: first.point, rotation };
  const relative = Rigid.prepareLocalPoint(local);
  const patch = points.filter((p) => p !== first && depth - p.depth <= Film.FILM_REFINEMENT)
    .map(({ point }) => relative(point));
  const parent = Rigid.prepareParent(local);
  return {
    bone,
    reach,
    patch,
    flexion,
    read(bones: Bones): Frame {
      return Rigid.prepareCompose(Rigid.bone(bones[Index[bone]]!))(local);
    },
    lowest(placed: Frame): number {
      const carrier = parent(placed);
      let y = Infinity;
      for (const read of low) y = Math.min(y, read(carrier));
      return y;
    },
  };
}
