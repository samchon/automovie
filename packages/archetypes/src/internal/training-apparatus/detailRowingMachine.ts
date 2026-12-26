import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeRowingMachine } from "../../models/gym/AutoMovieArchetypeRowingMachine";
import { quantity } from "../authored-measures/quantity";
import { dressModel } from "../detail-forms/dressModel";
import { extrudedForm } from "../detail-forms/extrudedForm";
import { TRAINING_DRESSES } from "./TRAINING_DRESSES";

/** The ways in from the four corners of the housing. */
const INWARD = [[1, 1], [-1, 1], [-1, -1], [1, -1]] as const;

/** A rowing machine, whose open housing round a fan has moulded edges and round corners. */
export function detailRowingMachine(
  model: IAutoMovieModelDeclaration<AutoMovieArchetypeRowingMachine.Affordance, AutoMovieArchetypeRowingMachine.Dimension>,
  detail: AutoMovieArchetypeDetail.TMode | undefined,
): typeof model {
  return dressModel(model, detail, TRAINING_DRESSES.rowingMachine, () => model.parts.flatMap((part) => {
    const form = extrudedForm(part, INWARD, quantity<AutoMovieArchetypeRowingMachine.Dimension>("caseWidth"), [
      [0, 0.08], [0.03, 0.03], [0.08, 0], [0.48, 0], [0.49, 0.01], [0.51, 0.01], [0.52, 0], [0.92, 0], [0.97, 0.03], [1, 0.08],
    ], 0.06);
    return form ? [{ part: part.id, form }] : [];
  }));
}
