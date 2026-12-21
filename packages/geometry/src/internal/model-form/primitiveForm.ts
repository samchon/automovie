import type {
  IAutoMoviePhysicalShape, IAutoMoviePrimitiveShape, IAutoMovieRigidTransform,
  IAutoMovieTransform, IAutoMovieVector3,
} from "@automovie/interface";

import { buildPhysicalHullFaces } from "../convex-hull/physical-hull/buildPhysicalHullFaces";
import { capsuleMass } from "../physical-mass-properties/capsuleMass";
import { tessellate } from "../primitive-meshing/tessellate";
import { identity } from "../rigid-transforms/transform/identity";
import type { IModelForm } from "./IModelForm";

// Newton f895949fd4a4 newton/_src/geometry/inertia.py:169-389,
// tests/test_inertia.py:109,165-212,308. Rotate the symmetry axis to Y.
// Here the cone's base is at +height/2 so the centroid has positive Y.
export function primitiveForm(
  shape: Exclude<IAutoMoviePrimitiveShape, { type: "plane" }>,
  frame: IAutoMovieTransform = identity(),
): IModelForm {
  const local: IAutoMovieTransform = identity();
  const transform: IAutoMovieRigidTransform = { position: local.translation, rotation: local.rotation };
  const base: IAutoMoviePhysicalShape.IBase = { id: "", material: "", transform };
  const centroid: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  let solid: IAutoMoviePhysicalShape;
  let volume: number;
  let unit: IAutoMovieVector3;
  if (shape.type === "box") {
    const { width: x, height: y, depth: z } = shape;
    if (x <= 0 || y <= 0 || z <= 0) throw new RangeError("A box needs three positive dimensions");
    solid = { ...base, kind: "box", halfExtents: { x: x / 2, y: y / 2, z: z / 2 } };
    volume = x * y * z;
    unit = { x: (y * y + z * z) / 12, y: (x * x + z * z) / 12, z: (x * x + y * y) / 12 };
  } else {
    const r: number = shape.radius;
    const h: number = shape.type === "sphere" ? 0 : shape.height;
    if (r <= 0 || (shape.type !== "sphere" && h <= 0)) throw new RangeError("Invalid radius or height");
    if (shape.type === "sphere" || shape.type === "capsule") {
      const halfLength: number = h / 2;
      if (shape.type === "capsule" && halfLength === 0)
        throw new RangeError("Unrepresentable capsule half-length");
      solid = shape.type === "sphere" ? { ...base, kind: "sphere", radius: r }
        : { ...base, kind: "capsule", radius: r, halfLength };
      ({ volume, inertia: unit } = capsuleMass(r, halfLength));
    } else {
      const rr: number = r * r;
      const cylinder: number = Math.PI * rr * h;
      let radial: number;
      let axial: number;
      const positions: number[] = tessellate(shape).positions;
      const points: IAutoMovieVector3[] = [];
      for (let i: number = 0; i < positions.length; i += 3)
        points.push({ x: positions[i]!, y: positions[i + 1]!, z: positions[i + 2]! });
      const hull = buildPhysicalHullFaces(points);
      solid = { ...base, kind: "hull", points: hull.vertices, hull };
      if (shape.type === "cone") {
        volume = cylinder / 3;
        centroid.y = h / 4;
        radial = 3 * rr / 20 + 3 * h * h / 80;
        axial = 3 * rr / 10;
      } else {
        volume = cylinder;
        radial = rr / 4 + h * h / 12;
        axial = rr / 2;
      }
      unit = { x: radial, y: axial, z: radial };
    }
  }
  // Own volume and inertia products can overflow binary64 on huge primitives.
  if (
    volume <= 0 ||
    volume === Infinity ||
    Math.min(unit.x, unit.y, unit.z) <= 0 ||
    Math.max(unit.x, unit.y, unit.z) === Infinity
  )
    throw new RangeError("Primitive moments out of range");
  return { geometry: { type: "primitive", shape }, frame, solid, centroid, unit, volume,
    inertiaRotation: local.rotation };
}
