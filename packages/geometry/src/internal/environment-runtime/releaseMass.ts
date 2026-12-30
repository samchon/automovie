import type { IAutoMoviePhysicalShape, IAutoMovieRigMass } from "@automovie/interface";

import type { IModelForm } from "../model-form/IModelForm";
import { preparePhysicalInertiaTensor } from "../physical-inertia/preparePhysicalInertiaTensor";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { multiply } from "../rotation/quaternion/multiply";
import { add, scale } from "../vectors/vector3";

/** Reuse the convex parts' volume integrals in the frame that the replacement body inherits. */
export function releaseMass(
  mass: number, forms: readonly IModelForm[], shapes: readonly IAutoMoviePhysicalShape[],
): IAutoMovieRigMass {
  const volume = forms.reduce((sum, form) => sum + form.volume, 0);
  const parts = forms.map((form, index) => {
    const { transform } = shapes[index]!;
    const kg = mass * (form.volume / volume);
    return {
      mass: kg,
      centerOfMass: preparePoint(transform)(form.centroid),
      inertia: scale(form.unit, kg),
      inertiaRotation: multiply(transform.rotation, form.inertiaRotation),
    };
  });
  const centre = parts.length === 1 ? parts[0]!.centerOfMass :
    scale(parts.reduce((sum, part) => add(sum, scale(part.centerOfMass, part.mass)), { x: 0, y: 0, z: 0 }), 1 / mass);
  const tensor = preparePhysicalInertiaTensor(parts)(parts, centre);
  return {
    mass, centre,
    moments: { x: tensor[0]![0]!, y: tensor[1]![1]!, z: tensor[2]![2]! },
    products: { x: tensor[1]![2]!, y: tensor[2]![0]!, z: tensor[0]![1]! },
  };
}
