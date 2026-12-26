import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeSpringboard } from "../../models/gym/AutoMovieArchetypeSpringboard";
import { quantity } from "../authored-measures/quantity";
import { dressModel } from "../detail-forms/dressModel";
import { extrudedForm } from "../detail-forms/extrudedForm";
import { TRAINING_DRESSES } from "./TRAINING_DRESSES";

/** A springboard whose deck rolls off at both of its sides, where the carpet turns down. */
export function detailSpringboard(
  model: IAutoMovieModelDeclaration<AutoMovieArchetypeSpringboard.Affordance, AutoMovieArchetypeSpringboard.Dimension>,
  detail: AutoMovieArchetypeDetail.TMode | undefined,
): typeof model {
  return dressModel(model, detail, TRAINING_DRESSES.springboard, () => model.parts.flatMap((part) => {
    if (part.shape.type !== "extrusion") return [];
    // The outline runs along the underside and then back along the top.
    const { length } = part.shape.outer;
    const inward = Array.from({ length }, (_, corner) => [0, corner < length / 2 ? 1 : -1] as const);
    const form = extrudedForm(part, inward, quantity<AutoMovieArchetypeSpringboard.Dimension>("deck"), [
      [0, 0.38], [0.004, 0.2], [0.012, 0.06], [0.024, 0], [0.976, 0], [0.988, 0.06], [0.996, 0.2], [1, 0.38],
    ]);
    return form ? [{ part: part.id, form }] : [];
  }));
}
