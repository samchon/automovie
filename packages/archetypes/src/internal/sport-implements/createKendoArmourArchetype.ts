import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeKendoArmour } from "../../models/sport/equipment/AutoMovieArchetypeKendoArmour";
import { KENDO_ARMOUR_BANDS } from "./KENDO_ARMOUR_BANDS";
import { KENDO_ARMOUR_UNITS } from "./KENDO_ARMOUR_UNITS";
import { declareKendoArmour } from "./declareKendoArmour";

/** Draw and compile one piece of kendo armour. */
export function createKendoArmourArchetype(
  params: AutoMovieArchetypeKendoArmour.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeKendoArmour.Affordance,
  AutoMovieArchetypeKendoArmour.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeKendoArmour.Dimension,
    { kind: AutoMovieArchetypeKendoArmour.Kind }
  >({
    family: "kendoArmour",
    units: KENDO_ARMOUR_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: params.kind,
        options: {
          men: { bands: KENDO_ARMOUR_BANDS.men },
          do: { bands: KENDO_ARMOUR_BANDS.do },
          kote: { bands: KENDO_ARMOUR_BANDS.kote },
          tare: { bands: KENDO_ARMOUR_BANDS.tare },
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareKendoArmour(dimensions.value, params.id),
  );
}
