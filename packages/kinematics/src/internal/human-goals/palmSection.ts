import {
  AutoMovieGeometryPhysicalHullFaces as Hull,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieMotionFrameTargetPalmSection,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IRig } from "../performance/retainedRigs";

/** Tangent contact in bone coordinates for a flat palm beside the midline. */
export function palmSection(
  rig: IRig,
  target: IAutoMovieMotionFrameTargetPalmSection,
  palm: Frame,
): Frame | undefined {
  const part = (rig.geometry ?? rig.segments ?? rig.profile)?.segments.find(
    (segment) => segment.bone === target.bone,
  );
  const breadth: number | undefined = rig.measures?.get("handBreadth");
  const length: number | undefined = rig.measures?.get("hand");
  if (
    !part ||
    !breadth ||
    !length ||
    !(target.lateral >= 0 &&
    Number.isFinite(target.lateral))
  )
    return undefined;
  const up: Vector = { x: 0, y: 1, z: 0 };
  const forward: Vector = { x: 0, y: 0, z: 1 };
  const x: number = (target.side === "left" ? breadth : -breadth) *
    target.lateral;
  const sign = target.face === "back" ? -1 : 1;
  // The extreme point of a hull
  // section at x is a vertex of the section, hence lies on a hull edge.
  let point: Vector | undefined;
  let normal: Vector | undefined;
  for (const shape of part.shapes) {
    if (shape.kind !== "hull") return undefined;
    const hull = shape.hull ?? Hull.build(shape.points, false);
    const map = Rigid.preparePoint(shape.transform);
    for (const face of hull.faces) {
      const n: Vector = Q.rotateVector(shape.transform.rotation, face.normal);
      if (sign * n.z <= 0) continue;
      let a: Vector = map(face.loop[face.loop.length - 1]!);
      for (const vertex of face.loop) {
        const b: Vector = map(vertex);
        if ((a.x <= x && x < b.x) || (b.x <= x && x < a.x)) {
          const hit: Vector = V.prepareLerp(a, b)((x - a.x) / (b.x - a.x));
          if (!point || sign * (hit.z - point.z) > 0) {
            point = hit;
            normal = n;
          }
        }
        a = b;
      }
    }
  }
  if (!point || !normal) return undefined;
  // The fingertip lies on x=0. Resolve the unit tangent's prescribed
  // x component along projected +X, then take the upward perpendicular.
  const reach: number = length -
    V.dot(palm.position, Q.rotateVector(palm.rotation, forward));
  const across: Vector = { x: 1, y: 0, z: 0 };
  const tangent: Vector = V.cross(across, normal);
  const share: number = -x / (reach * V.length(tangent));
  if (!(reach > 0 && Math.abs(share) < 1)) return undefined;
  const unit = V.normalize(tangent);
  const vertical: Vector = V.scale(unit, -sign);
  const fingers: Vector = V.add(
    V.scale(V.cross(normal, unit), share),
    V.scale(vertical, Math.sqrt(1 - share * share)),
  );
  if (!(fingers.y > 0)) return undefined;
  return {
    position: point,
    rotation: Rotation.aimPlane(up, forward, normal, fingers, 0),
  };
}
