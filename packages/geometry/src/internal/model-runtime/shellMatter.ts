import type {
  IAutoMoviePhysicalHullMass,
  IAutoMoviePrimitiveShape,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations";
import type { IModelForm } from "../model-form/IModelForm";
import { primitiveMatter } from "../model-form/primitiveMatter";
import { solidHullMass } from "../physical-mass-properties/solidHullMass";
import { insetHull } from "./insetHull";
import { remainingMatter } from "./remainingMatter";

/**
 * What a hollow form is made of: the solid less the solid that lies a wall's
 * thickness within it.
 *
 * @reference [Newton](https://github.com/newton-physics/newton): a thick spherical shell is the outer solid less the inner
 */
export function shellMatter(
  form: IModelForm,
  wall: number,
  part: string,
): Matter {
  if (wall <= 0)
    throw new RangeError(`The hollow part ${part} needs a positive wall`);
  const inner: Matter | null = cavity(form, wall, part);
  if (inner === null)
    throw new RangeError(`A wall of ${wall} m fills the hollow part ${part}`);
  // The cavity of a faceted round solid is faceted, so its outside has to be too.
  return remainingMatter([form.cell ?? form], [inner]);
}

type Matter = Pick<IModelForm, "volume" | "centroid" | "unit" | "inertiaRotation">;

/** The solid whose every face lies the wall within the form's, or null where the walls meet. */
function cavity(form: IModelForm, wall: number, part: string): Matter | null {
  if (
    form.geometry.type === "primitive" &&
    form.geometry.shape.type !== "plane"
  ) {
    const inner = insetPrimitive(form.geometry.shape, wall);
    if (inner === null) return null;
    const { volume, centroid, unit }: ReturnType<typeof primitiveMatter> = primitiveMatter(
      inner.shape,
    );
    return {
      volume,
      unit,
      inertiaRotation: { x: 0, y: 0, z: 0, w: 1 },
      centroid: { ...centroid, y: centroid.y + inner.rise },
    };
  }
  if (form.solid?.kind !== "hull" || !form.solid.hull)
    throw new RangeError(`The hollow part ${part} is no single convex solid`);
  const inner: ReturnType<typeof insetHull> = insetHull(form.solid.hull, wall);
  if (inner === null) return null;
  const mass: IAutoMoviePhysicalHullMass.IResult | null = solidHullMass(inner);
  if (mass === null) return null;
  const { volume, centerOfMass, inertia, inertiaRotation }: IAutoMoviePhysicalHullMass.IResult = mass;
  return { volume, centroid: centerOfMass, unit: inertia, inertiaRotation };
}

type Closed = Exclude<IAutoMoviePrimitiveShape, { type: "plane" }>;

/** A primitive a wall smaller on every side, and how far its middle rises. */
function insetPrimitive(
  shape: Closed,
  wall: number,
): { readonly shape: Closed; readonly rise: number } | null {
  if (shape.type === "box") {
    const width: number = shape.width - 2 * wall;
    const height: number = shape.height - 2 * wall;
    const depth: number = shape.depth - 2 * wall;
    return Math.min(width, height, depth) > 0
      ? { shape: { ...shape, width, height, depth }, rise: 0 }
      : null;
  }
  if (shape.type === "cone") {
    // The inner cone is the outer one scaled about the centre of its inscribed ball.
    const inscribed: number = shape.radius * shape.height /
      (shape.radius +
      hypotBinary64(shape.radius, shape.height));
    const share: number = 1 - wall / inscribed;
    if (share <= 0) return null;
    const height: number = share * shape.height;
    // The base lies at half the height along +Y, and a wall beneath it now.
    return {
      shape: { ...shape, radius: share * shape.radius, height },
      rise: (shape.height - height) / 2 - wall,
    };
  }
  const radius: number = shape.radius - wall;
  if (radius <= 0) return null;
  if (shape.type !== "cylinder")
    return { shape: { ...shape, radius }, rise: 0 };
  const height: number = shape.height - 2 * wall;
  return height > 0 ? { shape: { ...shape, radius, height }, rise: 0 } : null;
}
