import type {
  IAutoMoviePrimitiveShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import { capsuleMass } from "../physical-mass-properties/capsuleMass";
import type { IModelForm } from "./IModelForm";

/**
 * The volume, centroid and moments of a primitive about the Y axis, from its dimensions
 * alone. The base of a cone is at half its height, so its centroid has a positive Y.
 *
 * @reference [Newton](https://github.com/newton-physics/newton): the inertia of each primitive
 */
export function primitiveMatter(
  shape: Exclude<IAutoMoviePrimitiveShape, { type: "plane" }>,
): Pick<IModelForm, "volume" | "centroid" | "unit"> {
  let volume: number;
  let unit: IAutoMovieVector3;
  let rise: number = 0;
  if (shape.type === "box") {
    const { width: x, height: y, depth: z } = shape;
    if (x <= 0 || y <= 0 || z <= 0)
      throw new RangeError("A box needs three positive dimensions");
    volume = x * y * z;
    unit =
      { x: (y * y + z * z) / 12, y: (x * x + z * z) / 12, z: (x * x + y * y) / 12 };
  } else {
    const r: number = shape.radius;
    const h: number = shape.type === "sphere" ? 0 : shape.height;
    if (r <= 0 || (shape.type !== "sphere" && h <= 0))
      throw new RangeError("Invalid radius or height");
    if (shape.type === "sphere" || shape.type === "capsule") {
      if (shape.type === "capsule" && h / 2 === 0)
        throw new RangeError("Unrepresentable capsule half-length");
      ({ volume, inertia: unit } = capsuleMass(r, h / 2));
    } else {
      if (!(h / 2 > 0))
        throw new RangeError("Unrepresentable primitive half-height");
      const rr: number = r * r;
      const cylinder: number = Math.PI * rr * h;
      const cone: boolean = shape.type === "cone";
      volume = cone ? cylinder / 3 : cylinder;
      if (cone) rise = h / 4;
      const radial: number = cone
        ? 3 * rr / 20 + 3 * h * h / 80
        : rr / 4 + h * h / 12;
      unit = { x: radial, y: cone ? 3 * rr / 10 : rr / 2, z: radial };
    }
  }
  // Volume and inertia products can overflow binary64 on huge primitives.
  if (
    volume === 0 || volume === Infinity ||
    Math.min(unit.x, unit.y, unit.z) === 0 || Math.max(unit.x, unit.y, unit.z) === Infinity
  )
    throw new RangeError("Primitive moments out of range");
  return { volume, centroid: { x: 0, y: rise, z: 0 }, unit };
}
