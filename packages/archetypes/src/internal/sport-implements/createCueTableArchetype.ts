import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCueTable } from "../../models/sport/court/AutoMovieArchetypeCueTable";
import { CUE_TABLE_BANDS } from "./CUE_TABLE_BANDS";
import { CUE_TABLE_UNITS } from "./CUE_TABLE_UNITS";
import { declareCueTable } from "./declareCueTable";

/** Declare a pool table. */
export function createCueTableArchetype(
  params: AutoMovieArchetypeCueTable.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCueTable.Affordance,
  AutoMovieArchetypeCueTable.Dimension
> {
  return declareCueTable({
      family: "cueTable",
      units: CUE_TABLE_UNITS,
      seed,
      limits: {
        mass: { unit: "kg", minimum: 0, open: "minimum", maximum: null, required: true, source: "Weigh the complete assembly in kilograms." },
      },
      fixed: params,
      bands: CUE_TABLE_BANDS,
    }, params);
}
