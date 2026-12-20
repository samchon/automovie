import assert from "node:assert/strict";
import { test } from "vitest";

import { EQUID_INPUTS } from "../../../executable/cases/internal/EQUID_INPUTS";
import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeMule } from "./AutoMovieArchetypeMule";

test("preserves both measured mule cohorts without assigning ears from sex", () => {
  for (const sex of ["female", "male"] as const) {
    const figures = AutoMovieArchetypeMule.MEASURES[sex];
    const declaration = AutoMovieArchetypeMule.create({ ...EQUID_INPUTS.mule, ...figures });
    const { model } = requireArchetypeFixture(compiler.model.compile(declaration));
    assert.equal(model.archetype, AutoMovieArchetypeMule.ARCHETYPE);
    assert.equal(model.dimensions.withersHeight, figures.withersHeight);
    assert.equal(model.dimensions.girth, figures.girth);
    assert.ok(Math.abs((model.properties?.mass ?? 0) - figures.mass) <= 1e-12);
    assert.equal(model.dimensions.earWidth, EQUID_INPUTS.mule.body.head.ears === undefined
      ? undefined : EQUID_INPUTS.mule.body.head.ears.width * figures.withersHeight);
    assert.ok(model.affordances.some(({ id }) => id === "saddle"));
  }
});
