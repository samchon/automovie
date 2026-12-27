import type { IAutoMovieTransform } from "@automovie/interface";

import type { IModelForm } from "../model-form/IModelForm";
import type { IModelPlacement } from "../model-runtime/IModelPlacement";
import type { IClearanceSolid } from "./IClearanceSolid";
import { clearanceSolid } from "./clearanceSolid";

/** The solids of some forms of a placed part, with the part at `frame`. */
export function placementSolids(
  { element }: IModelPlacement, frame: IAutoMovieTransform, forms: readonly IModelForm[], name: string,
): IClearanceSolid[] {
  if (element.drawn)
    throw new RangeError(`Drawing-only part ${name} has no clearance solid`);
  if (!forms.length)
    throw new RangeError(`Missing clearance geometry on ${name}`);
  return forms.map((form, index) =>
    clearanceSolid(forms.length === 1 ? name : `${name}[${index}]`, frame, form),
  );
}
