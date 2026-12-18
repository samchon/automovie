import type {
  IAutoMovieCompiledModel,
  IAutoMovieModelPart,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { preparePoint } from "../../rigid-transforms/rigidTransform/preparePoint";
import { multiply } from "../../rotation/quaternion/multiply";
import { scale } from "../../vectors/vector3/scale";
import type { IModelBody } from "../IModelBody";
import { MODEL_ORIGIN } from "../MODEL_ORIGIN";
import { createModelPrimitive } from "../shapes/createModelPrimitive";

/** The bodies of some parts of a compiled model at rest, weightless ones left out. */
export function readModelBodies(
  model: Pick<IAutoMovieCompiledModel, "cells" | "masses">,
  parts: readonly IAutoMovieModelPart[],
): IModelBody[] {
  const bodies: IModelBody[] = [];
  for (const part of parts) {
    const mass: number = model.masses[part.id] ?? 0;
    if (mass === 0) continue;
    // A drawn part without a cell weighs nothing, so this is a primitive.
    const solid =
      model.cells.get(part.id) ??
      createModelPrimitive(
        (
          part.geometry as unknown as {
            shape: Parameters<typeof createModelPrimitive>[0];
          }
        ).shape,
      );
    const frame: IAutoMovieRigidTransform = {
      position: part.transform?.translation ?? MODEL_ORIGIN.position,
      rotation: part.transform?.rotation ?? MODEL_ORIGIN.rotation,
    };
    bodies.push({
      id: part.id,
      mass,
      centerOfMass: preparePoint(frame)(solid.centroid),
      inertia: scale(solid.unit, mass),
      inertiaRotation: multiply(frame.rotation, solid.inertiaRotation),
    });
  }
  return bodies;
}
