import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { prepareStationery } from "../../../internal/test/archetypes/prepareStationery";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { stationerySite } from "../../../internal/test/archetypes/stationerySite";
import { AutoMovieArchetypeFoodPortion } from "./AutoMovieArchetypeFoodPortion";

test("a steak is met over its whole upper face and yields as its author measured it", (): void => {
  const squeeze = {
    type: "squeeze",
    area: 0.0002,
    readings: [{ load: 5, depth: 0.004 }],
    greatest: 0.012,
    source: "Authored for this test.",
  } as const;
  const steak = AutoMovieArchetypeFoodPortion.create({
    kind: "steak",
    fixed: { width: 0.2, height: 0.035, depth: 0.12, mass: 0.6 },
    squeeze,
  });
  assert.equal(steak.physics?.material, "food");
  const { publication, model } = prepareStationery(steak);
  const top = stationerySite(model, "top");
  assert.ok(Math.abs(top.width! - 0.2) <= 1e-12 && Math.abs(top.depth! - 0.12) <= 1e-12);
  assert.equal(model.id, "steak");
  assert.equal(model.properties?.mass, 0.6);
  assert.deepEqual(
    requireArchetypeFixture(archetypeFamilyCompiler.model.product(publication, { type: "yields" })),
    { portion: squeeze },
  );
});
