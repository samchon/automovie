import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeTableTennisTable } from "../../models/sport/court/AutoMovieArchetypeTableTennisTable";
import { declareTableTennisTable } from "./declareTableTennisTable";

/** Compile a table tennis table at the ITTF Laws' dimensions. */
export function createTableTennisTableArchetype(
  params: AutoMovieArchetypeTableTennisTable.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeTableTennisTable.Affordance,
  never
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<never>({
    family: "tableTennisTable",
    units: {},
    seed,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareTableTennisTable(dimensions.value, params.id),
  );
}
