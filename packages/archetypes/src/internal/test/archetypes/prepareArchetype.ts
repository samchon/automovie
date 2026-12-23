import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelReader,
} from "@automovie/interface";
import assert from "node:assert/strict";

import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireArchetypeFixture } from "../../seeded-parameters/requireArchetypeFixture";

/**
 * Compile one model and read its parts and sites in any state of its joints.
 *
 * `site` gives a site's origin in the model's frame and `affordance` its
 * published record; both fail on an id the model does not have.
 */
export function prepareArchetype<Id extends string, Dimension extends string>(
  declaration: IAutoMovieModelDeclaration<Id, Dimension>,
) {
  const publication = requireArchetypeFixture(
    archetypeFamilyCompiler.model.compile(declaration),
  );
  const { model } = publication;
  const reader = requireArchetypeFixture(archetypeFamilyCompiler.model.prepare(publication, {
    tables: ["pose", "extent", "gap"],
    sites: model.affordances.map(({ id }) => id),
  }));
  const affordance = (id: Id) => {
    const found = model.affordances.find((candidate) => candidate.id === id);
    assert.ok(found, id);
    return found;
  };
  const site = (id: Id, state: IAutoMovieModelReader.IState = {}) => {
    const pose = requireArchetypeFixture(reader.read({ type: "pose", state }));
    const found = pose.affordances.find((candidate) => candidate.id === id);
    assert.ok(found, id);
    return found.frame.translation;
  };
  return { model, reader, affordance, site };
}
