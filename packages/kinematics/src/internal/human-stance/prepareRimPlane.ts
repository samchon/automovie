import {
  AutoMovieGeometryPhysics as Geometry,
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMoviePhysicalShape as Shape,
} from "@automovie/interface";

// The wire depth saturates halfway through the slab. Find a separating
// direction on its depth/height section instead. For a counter-clockwise
// convex section each left edge normal points into the limb. Maximize
// min(limb dot n) - max(box dot n) over the upper and side normals of
// both sections. The supporting edge can change as the knee turns over
// the rim. The original 3D pair reader still admits the result.
export function prepareRimPlane(
  limb: Shape, slab: Extract<Shape, { kind: "box" }>, placement: Frame,
) {
  const box = Rigid.prepareCompose(placement)(slab.transform);
  const relative = Rigid.prepareRelative(box);
  const points = Geometry.modelSolidCore(limb);
  const hull = Math3.prepareConvexHull2D();
  const max = slab.halfExtents;
  // Finite differences on another limb leave this solid unchanged.
  // Retain values, since a pose reader may reuse its frame object.
  let prior: Frame | undefined;
  let gap = 0;
  return (frame: Frame) => {
    const { position: p, rotation: q } = frame;
    if (prior && prior.position.x === p.x && prior.position.y === p.y && prior.position.z === p.z &&
        prior.rotation.x === q.x && prior.rotation.y === q.y && prior.rotation.z === q.z && prior.rotation.w === q.w)
      return gap;
    const place = Rigid.preparePoint(relative(frame));
    let bottom = Infinity, near = Infinity, far = -Infinity;
    const section = hull(
      points.points.map((point) => {
        const { y, z } = place(point);
        bottom = Math.min(bottom, y);
        near = Math.min(near, z);
        far = Math.max(far, z);
        return { x: z, y: 0, z: y };
      }),
    );
    let best = Math.max(bottom - max.y, near - max.z, -far - max.z);
    // The endpoints of each convex edge already minimize the inward
    // projection. No second scan of the hull is needed for that axis.
    for (const [i, p] of section.entries()) {
      const q = section[(i + 1) % section.length]!;
      const y = q.x - p.x, z = p.z - q.z;
      if (y <= 0) continue;
      best =
        Math.max(best, (y * (p.z - max.y) + z * p.x - Math.abs(z) * max.z) / Math.hypot(y, z));
    }
    prior =
      { position: { ...frame.position }, rotation: { ...frame.rotation } };
    gap = Math.max(0, points.radius - best);
    return gap;
  };
}
