import type { IAutoMovieAffordance, IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireArchetypeFixture } from "../../seeded-parameters/requireArchetypeFixture";

/** Read a writing or handling specimen through one publication. */
export function prepareStationery(declaration: IAutoMovieModelDeclaration, moving = false) {
  const publication = requireArchetypeFixture(compiler.model.compile(declaration));
  const { model } = publication;
  const reader = requireArchetypeFixture(compiler.model.prepare(publication, {
    tables: moving ? ["pose", "extent"] : ["extent"],
    sites: moving ? model.affordances.map(({ id }) => id) : [],
  }));
  return { publication, reader, model };
}

/** Require a named site from a compiled model or a prepared pose. */
export function stationerySite(
  model: { readonly affordances: readonly IAutoMovieAffordance[] },
  name: string,
) {
  const site = model.affordances.find(({ id }) => id === name);
  assert.ok(site, name);
  return site;
}
