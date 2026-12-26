import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeBalanceBeam } from "../../models/gym/AutoMovieArchetypeBalanceBeam";
import { quantity } from "../authored-measures/quantity";
import { dressModel } from "../detail-forms/dressModel";
import { extrudedForm } from "../detail-forms/extrudedForm";
import { BALANCE_DRESSES } from "./BALANCE_DRESSES";

/** The ways in from the six edges of the section, in the order of its outline. */
const INWARD = [[1, -1], [-1, -1], [-1, 0], [-1, 1], [1, 1], [1, 0]] as const;

/** A beam whose long edges are round, with a softer roll on its padded ends. */
export function detailBalanceBeam(
  model: IAutoMovieModelDeclaration<AutoMovieArchetypeBalanceBeam.Affordance, AutoMovieArchetypeBalanceBeam.Dimension>,
  detail: AutoMovieArchetypeDetail.TMode | undefined,
): typeof model {
  return dressModel(model, detail, BALANCE_DRESSES.balanceBeam, () => model.parts.flatMap((part) => {
    const form = extrudedForm(
      part, INWARD, quantity<AutoMovieArchetypeBalanceBeam.Dimension>("width"),
      part.id === "beam"
        ? [[0, 0], [1, 0]]
        : [[0, 0.12], [0.06, 0.04], [0.16, 0], [0.84, 0], [0.94, 0.04], [1, 0.12]],
      0.16,
    );
    return form ? [{ part: part.id, form }] : [];
  }));
}
