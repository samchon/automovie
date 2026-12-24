import assert from "node:assert/strict";
import { test } from "vitest";

import { TABLETOP_INPUTS } from "../../../executable/cases/internal/TABLETOP_INPUTS";
import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { markCentre } from "../../../internal/test/archetypes/markCentre";
import { prepareStationery, stationerySite } from "../../../internal/test/archetypes/prepareStationery";
import { AutoMovieArchetypePlayingCard } from "./AutoMovieArchetypePlayingCard";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

test("prints a back inside its border on top and the suit on the underside", () => {
  for (const suit of ["hearts", "diamonds", "clubs", "spades"] as const) {
    const publication = requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypePlayingCard.create({
      location: { file: "src/models/props/equipment/AutoMovieArchetypePlayingCard.test.ts", line: 15, column: 73 },
      ...TABLETOP_INPUTS.card, suit, border: 0.004, pip: 0.03,
    })));
    const reader = requireArchetypeFixture(compiler.model.prepare(publication, { tables: ["mesh"], sites: [] }));
    const size = (part: string, axis: 0 | 1 | 2): number => {
      const { mesh } = requireArchetypeFixture(reader.read({ type: "mesh", part, state: {} }));
      const values = mesh.positions.filter((_, index) => index % 3 === axis);
      return Math.max(...values) - Math.min(...values);
    };
    assert.ok(Math.abs(size("back", 0) - (0.0635 - 0.008)) <= 1e-9, `${suit} back width`);
    assert.ok(Math.abs(size("back", 2) - (0.0889 - 0.008)) <= 1e-9, `${suit} back length`);
    assert.ok(Math.abs(markCentre(reader, "back").y - TABLETOP_INPUTS.card.thickness) <= 1e-12, `${suit} back on top`);
    assert.ok(size("suit", 2) > 0.9 * 0.03 && size("suit", 2) <= 0.03 + 1e-9, `${suit} sign ${size("suit", 2)}`);
    assert.ok(Math.abs(markCentre(reader, "suit").y) <= 1e-12, `${suit} on the underside`);
  }
});

test("card stock edits move the top socket and change the pinch and mass together", () => {
  const card = AutoMovieArchetypePlayingCard.create({ location: { file: "src/models/props/equipment/AutoMovieArchetypePlayingCard.test.ts", line: 11, column: 16 }, ...TABLETOP_INPUTS.card, id: "deck" });
  const original = prepareStationery(card);
  const edit = (thickness: number, mass: number) => ({
    ...card,
    draw: { ...card.draw, fixed: { ...card.draw.fixed, thickness, mass } },
  });
  const heavy = prepareStationery(edit(0.00045, 0.0024));
  const invalid = compiler.model.compile(edit(0, 0.0024));
  const faults = requireDrawnFaults(invalid);
  assert.ok(faults.some((error) => error.segments.includes("thickness")));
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
