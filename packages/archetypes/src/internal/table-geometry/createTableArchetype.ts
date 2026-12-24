import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeTable } from "../../models/furniture/AutoMovieArchetypeTable";
import { addTableContacts } from "./addTableContacts";
import { declareTable } from "./declareTable";
import { drawTable } from "./drawTable";

/** A table or counter with its top, its edges and what it stands on. */
export function createTableArchetype(
  params: AutoMovieArchetypeTable.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeTable.Affordance,
  AutoMovieArchetypeTable.Dimension
> {
  return addTableContacts(
    declareTable(params, drawTable(params, seed)),
    params,
  );
}
