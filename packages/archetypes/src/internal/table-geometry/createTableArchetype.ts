import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeTable } from "../../models/furniture/AutoMovieArchetypeTable";
import { TABLE_FORMS } from "./TABLE_FORMS";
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
  const form: Readonly<AutoMovieArchetypeTable.IForm> =
    params.form ?? TABLE_FORMS[params.kind];
  return addTableContacts(
    declareTable(params, form, drawTable(params, form, seed)),
    form.support,
  );
}
