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
): IModelForm {
  // Read the moments before tessellating, so huge radii cannot overflow the segment counts.
  const matter: ReturnType<typeof primitiveMatter> = primitiveMatter(shape);
  const localRotation = { x: 0, y: 0, z: 0, w: 1 };
  const base: IAutoMoviePhysicalShape.IBase = {
    id: "",
    material: "",
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: localRotation },
  };
  let solid: IAutoMoviePhysicalShape;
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
  return {
    geometry: { type: "primitive", shape },
    frame,
    solid,
    ...matter,
    inertiaRotation: localRotation,
  };
}
