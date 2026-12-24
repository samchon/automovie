import type {
  IAutoMovieCombinePhysicalMassProperties,
  IAutoMoviePhysicalHullFaces,
  IAutoMoviePhysicalHullMass,
  IAutoMoviePrimitiveShape,
  IAutoMoviePrincipalTensorFrame,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IModelForm } from "../model-form/IModelForm";
import { primitiveForm } from "../model-form/primitiveForm";
import { preparePhysicalInertiaTensor } from "../physical-inertia/preparePhysicalInertiaTensor";
import { physicalPrincipalAxes } from "../physical-mass-properties/physicalPrincipalAxes";
import { solidHullMass } from "../physical-mass-properties/solidHullMass";
import { addScaled, scale } from "../vectors/vector3";
import { insetHull } from "./insetHull";

/**
 * What a hollow form is made of: the solid less the solid that lies a wall's
 * thickness within it.
 *
 * With `true` the wall is too thin to count, which has a closed form for a sphere
 * alone, and the volume stays the enclosed one.
 *
 * @reference newton/_src/geometry/inertia.py:169-205 of Newton at f895949fd4a4
 *   takes a thin spherical shell's moment about any diameter as 2/3 of its mass
 *   times its radius squared, and a thick one as the outer solid less the inner.
 */
export function shellMatter(
  form: IModelForm,
  wall: true | number,
  part: string,
): Matter {
  if (wall === true) {
    if (form.solid?.kind !== "sphere")
      throw new RangeError(`State the wall of the hollow part ${part} in metres`);
    const moment: number = 2 * form.solid.radius * form.solid.radius / 3;
    return { ...form, unit: { x: moment, y: moment, z: moment } };
  }
  if (wall <= 0)
    throw new RangeError(`The hollow part ${part} needs a positive wall`);
  const inner: Matter | null = cavity(form, wall, part);
  if (inner === null)
    throw new RangeError(`A wall of ${wall} m fills the hollow part ${part}`);
  const volume: number = form.volume - inner.volume;
  const centroid: IAutoMovieVector3 = scale(
    addScaled(scale(form.centroid, form.volume), inner.centroid, -inner.volume),
    1 / volume,
  );
  const rows: readonly IAutoMovieCombinePhysicalMassProperties.IPart[] = [
    {
      mass: form.volume,
      centerOfMass: form.centroid,
      inertia: scale(form.unit, form.volume),
      inertiaRotation: form.inertiaRotation,
    },
    {
      mass: -inner.volume,
      centerOfMass: inner.centroid,
      inertia: scale(inner.unit, -inner.volume),
      inertiaRotation: inner.inertiaRotation,
    },
  ];
  const { moments, rotation }: IAutoMoviePrincipalTensorFrame = physicalPrincipalAxes(
    preparePhysicalInertiaTensor(rows)(rows, centroid),
  );
  return {
    volume,
    centroid,
    unit: scale(moments, 1 / volume),
    inertiaRotation: rotation,
  };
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
    const { volume, centroid, unit, inertiaRotation }: IModelForm = primitiveForm(
      inner.shape,
    );
    return {
      volume,
      unit,
      inertiaRotation,
      centroid: { ...centroid, y: centroid.y + inner.rise },
    };
  }
  if (form.solid?.kind !== "hull" || !form.solid.hull)
    throw new RangeError(`The hollow part ${part} is no single convex solid`);
  const hull: Pick<IAutoMoviePhysicalHullFaces.IHull, "centre" | "faces"> | null = insetHull(
    form.solid.hull,
    wall,
  );
  if (hull === null) return null;
  const mass: IAutoMoviePhysicalHullMass.IResult | null = solidHullMass(hull);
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
      Math.hypot(shape.radius, shape.height));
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
