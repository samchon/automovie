import type { IAutoMovieModelPhysics } from "@automovie/interface";

import type { IModelBounds } from "../IModelBounds";
import type { IModelContext } from "../IModelContext";
import type { IModelPartReading } from "../IModelPartReading";
import { readModelPart } from "../readModelPart";
import { measureModelBounds } from "../shapes/measureModelBounds";
import type { IModelLoad } from "./IModelLoad";

/**
 * The total mass of a model's own parts, kilograms: the stated one, a measured
 * rate times a part's length or area, or the sum of the masses stated for its
 * parts.
 *
 * A mass per metre follows `ChBeamSectionEulerAdvancedGeneric` of Chrono
 * `b9c7456` (`src/chrono/fea/ChBeamSectionEuler.h`), whose section states the
 * mass per unit length beside its stiffness, and one per square metre the
 * per-area `density` of `ModelBuilder.add_cloth_mesh` of Newton `f895949fd4`
 * (`newton/_src/sim/builder.py`). The sum of stated masses is that of
 * `mjCBody::InertiaFromGeom` of MuJoCo `da8449a12f`
 * (`src/user/user_objects.cc`).
 *
 * @param loads The loads, with every group's and likeness's mass worked out.
 * @throws {Error} If no part states what the total is computed from.
 */
export function totalModelMass(
  context: IModelContext,
  loads: readonly IModelLoad[],
  { mass, massPer }: Pick<IAutoMovieModelPhysics, "mass" | "massPer">,
): number {
  if (mass !== undefined) {
    if (!(mass >= 0 && mass < Infinity))
      throw new Error(`its mass of ${mass} is negative or not finite`);
    return mass;
  }
  if (massPer !== undefined) {
    const rate: number =
      "metre" in massPer ? massPer.metre : massPer.squareMetre;
    if (!(rate >= 0 && rate < Infinity))
      throw new Error(`its rate of ${rate} is negative or not finite`);
    const part: IModelPartReading = readModelPart(context, massPer.part);
    const bounds: IModelBounds | null = measureModelBounds({
      solids: part.solids,
      drawn: [],
    });
    if (bounds === null)
      throw new Error(`"${massPer.part}" has no solid to measure its mass by`);
    const axis: "x" | "y" | "z" =
      "metre" in massPer ? massPer.along : massPer.across;
    const size: number = bounds.max[axis] - bounds.min[axis];
    if ("metre" in massPer) return rate * size;
    let volume: number = 0;
    for (const [solid] of part.solids) volume += solid.volume;
    return rate * (volume / size);
  }
  let total: number = 0;
  for (const load of loads)
    if (load.mass !== null) total += load.mass;
    else if (load.solids.length !== 0)
      throw new Error(
        `its physics states no total, so "${load.id}" must state a mass`,
      );
  return total;
}
