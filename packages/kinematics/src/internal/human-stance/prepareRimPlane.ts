import {
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryPhysics as Geometry,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMoviePhysicalShape as Shape,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

// The wire depth saturates halfway through the slab. Find a separating
// direction on its depth/height section instead. For a counter-clockwise
// convex section each left edge normal points into the limb. Maximize
// min(limb dot n) - max(box dot n) over the upper and side normals of
// both sections. Freeze that plane for the local descent. The original
// 3D pair reader still admits the result.
export function prepareRimPlane(
  limb: Shape, pose: Frame, slab: Extract<Shape, { kind: "box" }>, placement: Frame,
) {
  const box = Rigid.prepareCompose(placement)(slab.transform);
  const local = Rigid.prepareRelative(box)(pose);
  const points = Geometry.modelSolidCore(limb);
  const place = Rigid.preparePoint(local);
  const section = Math3.prepareConvexHull2D()(points.points.map((point) => {
    const { y, z } = place(point);
    return { x: z, y: 0, z: y };
  }));
  const max = slab.halfExtents;
  let best = -Infinity, up = 1, forward = 0;
  function axis(y: number, z: number) {
    let lo = Infinity;
    for (const point of section) lo = Math.min(lo, y * point.z + z * point.x);
    const gap = lo - y * max.y - Math.abs(z) * max.z;
    if (gap > best) {
      best = gap;
      up = y;
      forward = z;
    }
  }
  axis(1, 0);
  axis(0, 1);
  axis(0, -1);
  for (const [i, p] of section.entries()) {
    const q = section[(i + 1) % section.length]!;
    const y = q.x - p.x, z = p.z - q.z;
    if (y <= 0) continue;
    const length = Math.hypot(y, z);
    axis(y / length, z / length);
  }
  const normal = Q.rotateVector(box.rotation, { x: 0, y: up, z: forward });
  const limit = V.dot(box.position, normal) + up * max.y + Math.abs(forward) * max.z + points.radius;
  return (frame: Frame) => {
    const direction = Rigid.prepareLocalDirection(frame)(normal);
    let support = Infinity;
    for (const point of points.points) support = Math.min(support, V.dot(point, direction));
    return Math.max(0, limit - V.dot(frame.position, normal) - support);
  };
}
