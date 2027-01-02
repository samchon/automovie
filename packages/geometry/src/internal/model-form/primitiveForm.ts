import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePrimitiveShape,
  IAutoMovieTransform,
} from "@automovie/interface";

import { roundCounts } from "../primitive-meshing/roundCounts";
import { identity } from "../rigid-transforms/transform/identity";
import type { IModelForm } from "./IModelForm";
import { primitiveMatter } from "./primitiveMatter";
import { roundPrimitiveHull } from "./roundPrimitiveHull";

/** The form of a primitive about the Y axis, with the solid that touches others. */
export function primitiveForm(
  shape: Exclude<IAutoMoviePrimitiveShape, { type: "plane" }>,
  frame: IAutoMovieTransform = identity(),
  moments: boolean = true,
): IModelForm {
  const localRotation = { x: 0, y: 0, z: 0, w: 1 };
  // Read the moments before tessellating, so huge radii cannot overflow the segment counts.
  const base: IAutoMoviePhysicalShape.IBase = {
    id: "",
    material: "",
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: localRotation },
  };
  let matter: ReturnType<typeof primitiveMatter>;
  let solid: IAutoMoviePhysicalShape;
  if (moments) {
    matter = primitiveMatter(shape);
    if (shape.type === "box")
      solid = {
        ...base,
        kind: "box",
        halfExtents: { x: shape.width / 2, y: shape.height / 2, z: shape.depth / 2 },
      };
    else if (shape.type === "sphere")
      solid = { ...base, kind: "sphere", radius: shape.radius };
    else if (shape.type === "capsule")
      solid =
        { ...base, kind: "capsule", radius: shape.radius, halfLength: shape.height / 2 };
    else {
      const hull = roundPrimitiveHull(
        shape.type,
        shape.radius,
        shape.height,
        roundCounts(shape).sides,
      );
      solid = { ...base, kind: "hull", points: hull.vertices, hull };
    }
  } else {
    const zero = { x: 0, y: 0, z: 0 };
    matter = { volume: 0, centroid: zero, unit: zero };
    if (shape.type === "box") {
      const { width, height, depth } = shape;
      if (width <= 0 || height <= 0 || depth <= 0)
        throw new RangeError("A box needs three positive dimensions");
      solid = {
        ...base,
        kind: "box",
        halfExtents: { x: width / 2, y: height / 2, z: depth / 2 },
      };
    } else if (shape.type === "sphere") {
      const radius: number = shape.radius;
      if (radius <= 0) throw new RangeError("Invalid radius or height");
      solid = { ...base, kind: "sphere", radius };
    } else if (shape.type === "capsule") {
      const { radius, height } = shape;
      if (radius <= 0 || height <= 0)
        throw new RangeError("Invalid radius or height");
      if (height / 2 === 0)
        throw new RangeError("Unrepresentable capsule half-length");
      solid = { ...base, kind: "capsule", radius, halfLength: height / 2 };
    } else {
      const { radius, height } = shape;
      if (radius <= 0 || height <= 0)
        throw new RangeError("Invalid radius or height");
      if (height / 2 <= 0)
        throw new RangeError("Unrepresentable primitive half-height");
      const hull = roundPrimitiveHull(
        shape.type,
        radius,
        height,
        roundCounts(shape).sides,
      );
      solid = { ...base, kind: "hull", points: hull.vertices, hull };
    }
  }
  return {
    geometry: { type: "primitive", shape },
    frame,
    solid,
    ...matter,
    inertiaRotation: localRotation,
  };
}
