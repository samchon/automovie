import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePrimitiveShape,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { buildPhysicalHullFaces } from "../convex-hull/physical-hull/buildPhysicalHullFaces";
import { capsuleMass } from "../physical-mass-properties/capsuleMass";
import { tessellate } from "../primitive-meshing/tessellate";
import { identity } from "../rigid-transforms/transform/identity";
import type { IModelForm } from "./IModelForm";

/**
 * The form of a primitive about the Y axis. The base of a cone is at half its height, so its
 * centroid has a positive Y.
 *
 * @reference [Newton](https://github.com/newton-physics/newton): the inertia of each primitive
 */
export function primitiveForm(
  shape: Exclude<IAutoMoviePrimitiveShape, { type: "plane" }>,
  frame: IAutoMovieTransform = identity(),
): IModelForm {
  const localRotation = { x: 0, y: 0, z: 0, w: 1 };
  const transform: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: localRotation,
  };
  const base: IAutoMoviePhysicalShape.IBase = {
    id: "",
    material: "",
    transform,
  };
  const centroid: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  let solid: IAutoMoviePhysicalShape;
  let volume: number;
  let unit: IAutoMovieVector3;
  if (shape.type === "box") {
    const { width: x, height: y, depth: z } = shape;
    if (x <= 0 || y <= 0 || z <= 0)
      throw new RangeError("A box needs three positive dimensions");
    solid =
      { ...base, kind: "box", halfExtents: { x: x / 2, y: y / 2, z: z / 2 } };
    volume = x * y * z;
    unit =
      { x: (y * y + z * z) / 12, y: (x * x + z * z) / 12, z: (x * x + y * y) / 12 };
  } else {
    const r: number = shape.radius;
    const h: number = shape.type === "sphere" ? 0 : shape.height;
    if (r <= 0 || (shape.type !== "sphere" &&
      h <= 0))
      throw new RangeError("Invalid radius or height");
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
      // Check moments before tessellating so huge radii cannot overflow segment counts or OOM.
      if (
        !(volume > 0) ||
        !Number.isFinite(volume) ||
        !(Math.min(unit.x, unit.y, unit.z) > 0) ||
        !Number.isFinite(Math.max(unit.x, unit.y, unit.z))
      )
        throw new RangeError("Primitive moments out of range");
      const positions: number[] = tessellate(shape).positions;
      const pointCount: number = positions.length / 3;
      const points: IAutoMovieVector3[] = new Array<IAutoMovieVector3>(
        pointCount,
      );
      for (let j: number = 0; j < pointCount; ++j) {
        const i: number = 3 * j;
        points[j] =
          { x: positions[i]!, y: positions[i + 1]!, z: positions[i + 2]! };
      }
      const hull = buildPhysicalHullFaces(points);
      solid = { ...base, kind: "hull", points: hull.vertices, hull };
    }
  }
  // Own volume and inertia products can overflow binary64 on huge primitives.
  if (
    !(volume > 0) ||
    !Number.isFinite(volume) ||
    !(Math.min(unit.x, unit.y, unit.z) > 0) ||
    !Number.isFinite(Math.max(unit.x, unit.y, unit.z))
  )
    throw new RangeError("Primitive moments out of range");
  return {
    geometry: { type: "primitive", shape },
    frame,
    solid,
    centroid,
    unit,
    volume,
    inertiaRotation: localRotation,
  };
}
