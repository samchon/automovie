import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeKendoArmour } from "../../models/sport/equipment/AutoMovieArchetypeKendoArmour";
import { KENDO_ARMOUR_UNITS } from "./KENDO_ARMOUR_UNITS";
import { declareKendoArmour } from "./declareKendoArmour";

/** Declare one piece of kendo armour. */
export function createKendoArmourArchetype(
  params: AutoMovieArchetypeKendoArmour.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeKendoArmour.Affordance,
  AutoMovieArchetypeKendoArmour.Dimension
> {
  return declareKendoArmour({
    family: "kendoArmour",
    units: KENDO_ARMOUR_UNITS,
    seed,
    fixed: params,
    limits: {
      width: { unit: "m", minimum: 0, open: "minimum", maximum: null, required: true, source: "Measured width of the selected equipment" },
      height: { unit: "m", minimum: 0, open: "minimum", maximum: null, required: true, source: "Measured height of the selected equipment" },
      depth: { unit: "m", minimum: 0, open: "minimum", maximum: null, required: true, source: "Measured depth of the selected equipment" },
      mass: { unit: "kg", minimum: 0, open: "minimum", maximum: null, required: true, source: "Measured mass of the selected equipment" },
    },
    choices: {
      kind: {
        value: params.kind,
        options: {
          men: {},
          do: {},
          kote: {},
          tare: {},
        },
      },
    },
  }, params);
}
