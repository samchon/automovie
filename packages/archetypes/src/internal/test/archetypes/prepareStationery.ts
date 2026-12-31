import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireArchetypeFixture } from "./requireArchetypeFixture";

/** Read a writing or handling specimen through one publication. */
export function prepareStationery(declaration: IAutoMovieModelDeclaration, moving = false) {
  const publication = requireArchetypeFixture(archetypeFamilyCompiler.model.compile(declaration));
  const { model } = publication;
  const reader = requireArchetypeFixture(archetypeFamilyCompiler.model.prepare(publication, {
    tables: moving ? ["pose", "extent"] : ["extent"],
    sites: moving ? model.affordances.map(({ id }) => id) : [],
  }));
  return { publication, reader, model };
}
