import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeSurfboard } from "../../models/sport/equipment/AutoMovieArchetypeSurfboard";
import { quantity } from "../authored-measures/quantity";
import { dressModel } from "../detail-forms/dressModel";
import { extrudedForm } from "../detail-forms/extrudedForm";

type Dimension = AutoMovieArchetypeSurfboard.Dimension;

/** A surfboard whose fins are foiled: thickest inside, thin at their leading and trailing edges. */
export function detailSurfboard(
  model: IAutoMovieModelDeclaration<AutoMovieArchetypeSurfboard.Affordance, Dimension>,
  detail: AutoMovieArchetypeDetail.TMode | undefined,
): typeof model {
  return dressModel(model, detail, [], () => model.parts.flatMap((part) => {
    if (!part.id.startsWith("fin")) return [];
    // The outline runs from the root's front to its back, up the trailing edge and down the leading one.
    const form = extrudedForm(
      part, [[1, 0], [-1, 0], [-1, 0], [-1, 0], [1, 0], [1, 0]], quantity<Dimension>("finThickness"),
      [[0, 2.4], [0.15, 1.4], [0.35, 0.5], [0.5, 0], [0.65, 0.5], [0.85, 1.4], [1, 2.4]],
    );
    return form ? [{ part: part.id, form }] : [];
  }));
}
