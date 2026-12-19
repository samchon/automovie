import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeCueTable } from "../../models/sport/court/AutoMovieArchetypeCueTable";
import { CUE_TABLE_BANDS } from "./CUE_TABLE_BANDS";
import { CUE_TABLE_UNITS } from "./CUE_TABLE_UNITS";
import { declareCueTable } from "./declareCueTable";

/** Draw and compile a pool table. */
export function createCueTableArchetype(
  params: AutoMovieArchetypeCueTable.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeCueTable.Affordance,
  AutoMovieArchetypeCueTable.Dimension
> {
  const dimensions =
    AutoMovieCoreModelCompiler.draw<AutoMovieArchetypeCueTable.Dimension>({
      family: "cueTable",
      units: CUE_TABLE_UNITS,
      seed,
      fixed: params,
      bands: CUE_TABLE_BANDS,
    });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareCueTable(dimensions.value, params.id),
  );
}
