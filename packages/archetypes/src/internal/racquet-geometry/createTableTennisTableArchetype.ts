import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeTableTennisTable } from "../../models/sport/court/AutoMovieArchetypeTableTennisTable";
import { declareTableTennisTable } from "./declareTableTennisTable";

/** Declare a table tennis table at the ITTF Laws' dimensions. */
export function createTableTennisTableArchetype(
  params: AutoMovieArchetypeTableTennisTable.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeTableTennisTable.Affordance,
  "mass"
> {
  return declareTableTennisTable(params, {
    family: "tableTennisTable",
    units: { mass: "kg" },
    fixed: { mass: params.mass },
    limits: {
      mass: {
        minimum: 0, maximum: null, open: "minimum", unit: "kg", required: true,
        source: "Weigh the table, supports and net together.",
      },
    },
    seed,
  });
}
