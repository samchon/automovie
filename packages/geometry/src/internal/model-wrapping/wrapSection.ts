import type {
  IAutoMovieModelShapeDrape, IAutoMovieModelShapeStrap,
  IAutoMoviePhysicalHullFaces, IAutoMovieTransform, IAutoMovieVector3,
} from "@automovie/interface";

import { prepareVertices } from "../convex-hull/planarHull/prepareVertices";
import type { IModelPlacement } from "../model-runtime/IModelPlacement";
import { invertFrame } from "../model-runtime/invertFrame";
import { planarCentroid } from "../planar-area/planarCentroid";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { compose } from "../rigid-transforms/transform/compose";
import { rotateVector } from "../rotation/quaternion";
import { addScaled, dot, normalize, subtract } from "../vectors/vector3";
import type { IWrapSection } from "./IWrapSection";

export function wrapSection(
  shape: IAutoMovieModelShapeStrap | IAutoMovieModelShapeDrape,
  placed: IModelPlacement,
  plane: IAutoMovieTransform,
): IWrapSection {
  if (!(Number.isInteger(shape.segments) && shape.segments > 0 && shape.segments < 0xffffffff))
    throw new RangeError("Choose a positive segment count with room for both endpoints");
  const form = placed.forms[0];
  if (placed.forms.length !== 1 || !form || form.solid?.kind !== "hull" || !form.solid.hull)
    throw new RangeError(`Wrap ${shape.round} around one resolved convex polyhedron`);
  const hull: IAutoMoviePhysicalHullFaces.IHull = form.solid.hull;
  const local: IAutoMovieTransform = invertFrame(plane);
  const frame: IAutoMovieTransform = compose(local, compose(placed.frame, form.frame));
  const point = preparePoint({ position: frame.translation, rotation: frame.rotation });
  const vertices: IAutoMovieVector3[] = hull.vertices.map(point);
  const pole: IAutoMovieVector3 = point(hull.centre);
  const slab: IAutoMovieVector3[] = [];
  let low: IAutoMovieVector3 = pole;
  let high: IAutoMovieVector3 = pole;
  for (const v of vertices) {
    if (v.y < low.y) low = v;
    if (v.y > high.y) high = v;
    if (shape.type === "drape" && Math.abs(v.y) <= shape.width / 2) slab.push(v);
  }
  if (!(low.y < 0 && high.y > 0))
    throw new RangeError(`Move the wrapping plane through the interior of ${shape.round}`);

  // A convex combination of the interior pole and the opposite extreme
  // gives a strict interior origin on the cut. Work in its XZ plane.
  const end: IAutoMovieVector3 = pole.y > 0 ? low : high;
  const origin: IAutoMovieVector3 = addScaled(pole, subtract(end, pole), pole.y / (pole.y - end.y));
  origin.y = 0;
  // Bullet d3afe76132fc src/BulletCollision/CollisionShapes/btPolyhedralConvexShape.cpp:74-89.
  // Offset the 3D supporting planes before cutting so a tilted flank
  // clears the full radius. This is a mitered envelope, including at corners.
  const margin: number = shape.type === "strap" ? shape.radius + (shape.gap ?? 0) : 0;
  // Planar dual of CGAL 172aae39f218 Convex_hull_3/include/CGAL/Convex_hull_3/dual/
  // halfspace_intersection_with_constructions_3.h:113-132 and
  // Convex_hull_3/test/Convex_hull_3/test_halfspace_intersections.cpp:31-71.
  // Each translated face n.p <= h contributes the dual point n/h.
  const dual: IAutoMovieVector3[] = [];
  const offset: IAutoMovieVector3 = subtract(origin, frame.translation);
  for (const face of hull.faces) {
    const n: IAutoMovieVector3 = rotateVector(frame.rotation, face.normal);
    const h: number = face.offset + margin - dot(n, offset);
    if (!(h > 0)) throw new RangeError("The wrapping cut has no resolved interior");
    dual.push({ x: n.x / h, y: 0, z: n.z / h });
  }
  const normals: IAutoMovieVector3[] = prepareVertices("x", "z")(dual);
  const ring: IAutoMovieVector3[] = [];
  for (let i: number = 0; i < normals.length; ++i) {
    const a: IAutoMovieVector3 = normals[i]!;
    const b: IAutoMovieVector3 = normals[(i + 1) % normals.length]!;
    const det: number = a.x * b.z - a.z * b.x;
    if (!(det > 0)) throw new RangeError("The wrapping planes do not close a convex cut");
    ring.push({ x: origin.x + (b.z - a.z) / det, y: 0, z: origin.z + (a.x - b.x) / det });
  }
  const [x, z, area] = planarCentroid(ring, "x", "z", 0);
  if (!(area > 0 && area < Infinity)) throw new RangeError("The wrapping section has no usable area");

  if (shape.type === "drape") {
    // Support across the whole pad width also needs the hull edges cut by
    // its two side planes. trimesh b185452cfbb1 trimesh/intersections.py:292-340,
    // tests/test_section.py:8-50,263-290.
    if (!hull.edges) throw new RangeError("A pad needs the support hull's edges");
    for (const edge of hull.edges) {
      const a: IAutoMovieVector3 = point(edge[0]);
      const b: IAutoMovieVector3 = point(edge[1]);
      for (const y of [-shape.width / 2, shape.width / 2])
        if ((a.y < y && y < b.y) || (b.y < y && y < a.y))
          slab.push(addScaled(a, subtract(b, a), (y - a.y) / (b.y - a.y)));
    }
  }
  return { ring, center: { x, y: 0, z }, slab, toward: direction(shape.toward), direction, project };

  function project(p: IAutoMovieVector3): IAutoMovieVector3 {
    const v: IAutoMovieVector3 = rotateVector(local.rotation, subtract(p, plane.translation));
    return { x: v.x, y: 0, z: v.z };
  }

  function direction(axis: IAutoMovieVector3): IAutoMovieVector3 {
    const v: IAutoMovieVector3 = rotateVector(local.rotation, axis);
    if (!(Math.hypot(v.x, v.z) > 0)) throw new RangeError("Specify a direction in the wrapping plane");
    return normalize({ x: v.x, y: 0, z: v.z });
  }
}
