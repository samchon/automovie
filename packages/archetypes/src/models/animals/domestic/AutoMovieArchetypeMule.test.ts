import assert from "node:assert/strict";
import { test } from "vitest";

import { EQUID_INPUTS } from "../../../executable/cases/internal/EQUID_INPUTS";
import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeMule } from "./AutoMovieArchetypeMule";

test("preserves both measured mule cohorts without assigning ears from sex", () => {
  // Velasquez Mosquera, Corrales Alvarez and Bespalhok Jacometo 2020, Acta Sci Anim Sci 42:e46379, Table 1:
  // the height at the withers, the thoracic perimeter and the weight, metres and kilograms.
  for (const [sex, withersHeight, girth, mass] of [
    ["female", 1.304, 1.4785, 275.36], ["male", 1.3528, 1.5258, 298.88],
  ] as const) {
    const declaration = AutoMovieArchetypeMule.create({
      ...EQUID_INPUTS.mule, ...AutoMovieArchetypeMule.MEASURES[sex],
    });
    const { model } = requireArchetypeFixture(compiler.model.compile(declaration));
    assert.equal(model.archetype, AutoMovieArchetypeMule.ARCHETYPE);
    assert.ok(Math.abs(model.dimensions.withersHeight! - withersHeight) <= 1e-12, sex);
    assert.ok(Math.abs(model.dimensions.girth! - girth) <= 1e-12, sex);
    assert.ok(Math.abs(model.properties!.mass - mass) <= 1e-12, sex);
    const { ears } = EQUID_INPUTS.mule.body.head;
    assert.ok(ears);
    assert.ok(Math.abs(model.dimensions.earWidth! - ears.width * withersHeight) <= 1e-12, sex);
    assert.ok(model.affordances.some(({ id }) => id === "saddle"));
  }
});
