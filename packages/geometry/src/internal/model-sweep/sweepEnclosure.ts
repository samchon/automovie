import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBox,
  IAutoMovieVector3,
} from "@automovie/interface";

import { upperSum } from "../shape-separation/upperSum";

// The local box contains the entire shape. Only a strict separating
// projection can decide a pair that uses one of these enclosures.
export function sweepEnclosure(
  shape: IAutoMoviePhysicalShape,
): IAutoMoviePhysicalShapeBox {
  if (shape.kind === "box") return shape;
  const halfExtents: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  if (shape.kind === "hull") {
    for (const point of shape.points) for (
      const key of
      ["x", "y", "z"] as const
    )
      halfExtents[key] = Math.max(halfExtents[key], Math.abs(point[key]));
  } else {
    halfExtents.x = shape.radius;
    halfExtents.z = shape.radius;
    halfExtents.y =
      shape.kind === "sphere" ? shape.radius : upperSum(shape.radius, shape.halfLength);
  }
  if (
    Math.min(halfExtents.x, halfExtents.y, halfExtents.z) <= 0 ||
    // A radius and a half length can overflow in their sum.
    halfExtents.y === Infinity
  )
    throw new RangeError("No bounded solid extent");
  return {
    id: shape.id,
    material: shape.material,
    kind: "box",
    transform: shape.transform,
    halfExtents,
  };
}
