import type {
  IAutoMoviePrimitiveShape,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { primitiveCentroid } from "../../physical-mass-properties/primitiveCentroid";
import { primitiveUnitInertia } from "../../physical-mass-properties/primitiveUnitInertia";
import { primitiveVolume } from "../../physical-mass-properties/primitiveVolume";
import type { IModelSolid } from "../IModelSolid";
import { MODEL_ORIGIN } from "../MODEL_ORIGIN";

/**
 * A primitive as one solid.
 *
 * @throws {Error} If a dimension is not a positive finite number.
 */
export function createModelPrimitive(
  shape: Exclude<IAutoMoviePrimitiveShape, { type: "plane" }>,
  local: IAutoMovieRigidTransform = MODEL_ORIGIN,
): IModelSolid {
  for (const [name, value] of Object.entries(shape))
    if (name !== "type" && !(value > 0 && value < Infinity))
      throw new Error(`its ${name} of ${value} is not a positive finite length`);
  return {
    geometry: { type: "primitive", shape },
    cell: null,
    local,
    volume: primitiveVolume(shape),
    centroid: primitiveCentroid(shape),
    unit: primitiveUnitInertia(shape)!,
    inertiaRotation: MODEL_ORIGIN.rotation,
  };
}
