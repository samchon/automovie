import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeTable } from "../../models/furniture/AutoMovieArchetypeTable";
import { dressModel } from "../detail-forms/dressModel";
import { TABLE_FORMS } from "./TABLE_FORMS";
import { addTableContacts } from "./addTableContacts";
import { declareTable } from "./declareTable";
import { drawTable } from "./drawTable";
import { tableDress } from "./tableDress";

/** A table or counter with its top, its edges and what it stands on. */
export function createTableArchetype(
  { detail, ...params }: AutoMovieArchetypeTable.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeTable.Affordance,
  AutoMovieArchetypeTable.Dimension
> {
  const form: Readonly<AutoMovieArchetypeTable.IForm> =
    params.form ?? TABLE_FORMS[params.kind];
  return dressModel(
    addTableContacts(
      declareTable(params, form, drawTable(params, form, seed)),
      form.support,
    ),
    detail,
    tableDress(params.kind),
  );
}
