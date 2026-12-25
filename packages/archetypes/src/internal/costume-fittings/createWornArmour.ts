import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeArmour } from "../../models/weapons/AutoMovieArchetypeArmour";
import { ARMOUR_BANDS } from "./ARMOUR_BANDS";
import { ARMOUR_FORMS } from "./ARMOUR_FORMS";
import { ARMOUR_MODELS } from "./ARMOUR_MODELS";
import { declareWornArmour } from "./declareWornArmour";

/** A named piece, from its form and the museum's pieces of its kind. */
export function createWornArmour(
  kind: AutoMovieArchetypeArmour.Kind,
  params: AutoMovieArchetypeArmour.IPieceParams & { model?: string },
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeArmour.Affordance,
  AutoMovieArchetypeArmour.Dimension
> {
  return declareWornArmour(
    ARMOUR_FORMS[kind],
    params,
    {
      name: kind,
      model: params.model,
      models: ARMOUR_MODELS[kind],
      bands: ARMOUR_BANDS[kind],
    },
    seed,
  );
}
