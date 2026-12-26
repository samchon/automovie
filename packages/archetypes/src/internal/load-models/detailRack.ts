import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeRack } from "../../models/gym/AutoMovieArchetypeRack";
import { quantity } from "../authored-measures/quantity";
import { dressModel } from "../detail-forms/dressModel";
import { extrudedForm } from "../detail-forms/extrudedForm";
import { LOAD_DRESSES } from "./LOAD_DRESSES";

/** The ways in from the four long edges of an upright, whose ends stay on its height. */
const SIDES = [[1, 0], [-1, 0], [-1, 0], [1, 0]] as const;

/** A rack whose bored uprights have rolled edges. */
export function detailRack(
  model: IAutoMovieModelDeclaration<AutoMovieArchetypeRack.Affordance, AutoMovieArchetypeRack.Dimension>,
  detail: AutoMovieArchetypeDetail.TMode | undefined,
): typeof model {
  return dressModel(model, detail, LOAD_DRESSES.rack, () => model.parts.flatMap((part) => {
    const form = extrudedForm(part, SIDES, quantity<AutoMovieArchetypeRack.Dimension>("post"), [
      [0, 0.14], [0.03, 0.06], [0.07, 0.02], [0.14, 0], [0.86, 0], [0.93, 0.02], [0.97, 0.06], [1, 0.14],
    ]);
    return form ? [{ part: part.id, form }] : [];
  }));
}
