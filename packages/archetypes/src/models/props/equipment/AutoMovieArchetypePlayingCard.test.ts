import assert from "node:assert/strict";
import { test } from "vitest";

import { TABLETOP_INPUTS } from "../../../executable/cases/internal/TABLETOP_INPUTS";
import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { prepareStationery, stationerySite } from "../../../internal/test/archetypes/prepareStationery";
import { AutoMovieArchetypePlayingCard } from "./AutoMovieArchetypePlayingCard";

test("card stock edits move the top socket and change the pinch and mass together", () => {
  const card = AutoMovieArchetypePlayingCard.create({ location: { file: "src/models/props/equipment/AutoMovieArchetypePlayingCard.test.ts", line: 11, column: 16 }, ...TABLETOP_INPUTS.card, id: "deck" });
  const original = prepareStationery(card);
  const edit = (thickness: number, mass: number) => ({
    ...card,
    draw: { ...card.draw, fixed: { ...card.draw.fixed, thickness, mass } },
  });
  const heavy = prepareStationery(edit(0.00045, 0.0024));
  const invalid = compiler.model.compile(edit(0, 0.0024));
  assert.ok(!invalid.success);
  assert.ok(invalid.errors.some((error) => error.segments.includes("thickness")));
  for (const [{ reader, model }, thickness, mass] of [
    [heavy, 0.00045, 0.0024],
    [original, 0.0003, 0.0018],
  ] as const) {
    assert.equal(model.id, "deck");
    assert.equal(model.dimensions.thickness, thickness);
    assert.equal(model.properties?.mass, mass);
    assert.equal(stationerySite(model, "grip").aperture, thickness);
    assert.equal(stationerySite(model, "base").frame.translation.y, 0);
    assert.equal(stationerySite(model, "top").frame.translation.y, thickness);
    assert.equal(archetypeExtent(reader, "y").size, thickness);
    assert.ok(Math.abs(archetypeExtent(reader, "x").size - 0.0635) <= 1e-12);
    assert.ok(Math.abs(archetypeExtent(reader, "z").size - 0.0889) <= 1e-12);
  }
});
