import type {
  IAutoMovieModelElement,
  IAutoMovieModelShapeStrut,
} from "@automovie/interface";

import { sizingWeight } from "../model-form/sizingWeight";
import type { IModelInput } from "./IModelInput";
import type { IModelPlacement } from "./IModelPlacement";
import { measuredMass } from "./measuredMass";

/** A weighed head can set the size of the shaft which places it. Only demand geometry for unweighed parts. */
export function prepareSizingMass(
  input: IModelInput, elements: ReadonlyMap<string, IAutoMovieModelElement>,
  place: (id: string) => IModelPlacement,
): (weight: IAutoMovieModelShapeStrut.IWeight) => number {
  let share: number | undefined;
  return (weight): number => {
    if (weight.mass !== undefined) {
      if (weight.after?.length)
        throw new RangeError("Choose a weighed solid or a remaining mass");
      return weight.mass;
    }
    if (share !== undefined) return share;
    if (input.physics?.mass === undefined)
      throw new RangeError("A remainder needs a stated total mass");
    const after = new Set(weight.after);
    if (after.size !== (weight.after?.length ??
      0))
      throw new RangeError("Repeated part in the basis of a remaining mass");
    let count = 0;
    let common = true;
    for (const { shape, id } of elements.values()) {
      const other = sizingWeight(shape);
      if (!other || other.mass !== undefined) continue;
      const basis = other.after ?? [];
      if (basis.length !== after.size || new Set(basis).size !== basis.length ||
        basis.some((name) => !after.has(name)) || after.has(id))
        throw new RangeError("Solids sharing the remainder need one common set of other parts");
      common &&= other.density === weight.density;
      ++count;
    }
    let left = input.physics.mass / (input.physics.pieces ?? 1);
    for (const id of after) {
      const element = elements.get(id);
      if (!element || element.drawn || element.envelope)
        throw new RangeError(`No weighed material for ${id}`);
      if (element.mass !== undefined) {
        left -= element.mass;
        continue;
      }
      if (element.massPer) {
        left -= measuredMass(element.massPer, place(id));
        continue;
      }
      if (typeof element.density === "object" || element.share !== undefined)
        throw new RangeError(`Part ${id} needs its own mass or relative density`);
      if (!common)
        throw new RangeError("A volume deduction needs one density of the solids that share the remainder");
      const volume = place(id).forms.reduce(
        (sum, form) => sum + form.volume,
        0,
      );
      left -= volume * (element.density ?? 1) * weight.density;
    }
    const amount = left / count;
    // Remaining mass share can overflow to Infinity.
    if (amount <= 0 || Math.abs(amount) === Infinity)
      throw new RangeError("No positive mass remains for the solids that share it");
    share = amount;
    return share;
  };
}
