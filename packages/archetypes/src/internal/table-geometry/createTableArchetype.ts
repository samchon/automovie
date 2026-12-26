import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeDetail as Detail } from "../../models/core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeTable } from "../../models/furniture/AutoMovieArchetypeTable";
import { quantity } from "../authored-measures/quantity";
import { roundedPanel } from "./roundedPanel";
import { TABLE_FORMS } from "./TABLE_FORMS";
import { addTableContacts } from "./addTableContacts";
import { declareTable } from "./declareTable";
import { drawTable } from "./drawTable";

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
  const table = addTableContacts(
    declareTable(params, form, drawTable(params, form, seed)),
    form.support,
  );
  if (detail !== "high") return table;
  const dim = quantity<AutoMovieArchetypeTable.Dimension>;
  return Detail.apply(table, {
    detail,
    drawings: [{
      part: "top",
      form: roundedPanel(dim("length"), dim("top"), dim("depth"), 0.35),
    }],
  });
}
