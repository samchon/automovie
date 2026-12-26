import assert from "node:assert/strict";
import { test } from "vitest";

import { MOBILITY_INPUTS } from "../../executable/cases/internal/MOBILITY_INPUTS";
import { AutoMovieArchetypeCane } from "../../models/props/equipment/AutoMovieArchetypeCane";
import { AutoMovieArchetypeInfusionStand } from "../../models/props/equipment/AutoMovieArchetypeInfusionStand";
import { AutoMovieArchetypeWalker } from "../../models/props/equipment/AutoMovieArchetypeWalker";
import { archetypeExtent } from "../test/archetypes/archetypeExtent";
import { prepareStationery } from "../test/archetypes/prepareStationery";
import { stationerySite } from "../test/archetypes/stationerySite";

test("the walker contacts the floor on each front wheel and rear foot", () => {
  for (const model of ["adult", "junior"] as const) {
    const { reader } = prepareStationery(AutoMovieArchetypeWalker.create({ ...MOBILITY_INPUTS.walker, model }, 9));
    for (const side of ["Left", "Right"]) {
      const wheel = archetypeExtent(reader, "y", ["legFront" + side + "Wheel"]);
      const foot = archetypeExtent(reader, "y", ["legBack" + side]);
      assert.ok(Math.abs(wheel.low) <= 1e-12 && Math.abs(foot.low) <= 1e-12);
      assert.ok(Math.abs(wheel.size - 0.127) <= 1e-12);
    }
  }
});

test("the cane hand closes around the handle independently of the aluminium shaft", () => {
  const { reader, model } = prepareStationery(AutoMovieArchetypeCane.create({ ...MOBILITY_INPUTS.cane }, 3));
  assert.equal(stationerySite(model, "grip").aperture, MOBILITY_INPUTS.cane.handleDiameter);
  assert.ok(Math.abs(archetypeExtent(reader, "x", ["shaft"]).size - 0.01905) <= 1e-12);
  assert.ok(Math.abs(archetypeExtent(reader, "z", ["handle"]).size - MOBILITY_INPUTS.cane.handleLength) <= 1e-12);
});

test("a cane of the author's own shaft is held as its handle measures", () => {
  for (const [diameter, handleDiameter] of [[0.016, 0.034], [0.028, 0.03]] as const) {
    const { reader, model } = prepareStationery(AutoMovieArchetypeCane.create({
      sizes: "specimen", height: 0.85, diameter, handleDiameter, handleLength: 0.12, mass: 0.45,
    }));
    assert.equal(stationerySite(model, "grip").aperture, handleDiameter);
    assert.ok(Math.abs(archetypeExtent(reader, "x", ["shaft"]).size - diameter) <= 1e-12);
  }
});

test("the weighted base contributes exactly once to the mobile stand", () => {
  const { model } = prepareStationery(AutoMovieArchetypeInfusionStand.create({ ...MOBILITY_INPUTS.infusionStand, height: 1.8 }, 1));
  assert.ok(Math.abs(model.properties!.mass - 12) <= 1e-12);
  assert.ok(Math.abs(stationerySite(model, "hook").frame.translation.y - 1.8) <= 1e-12);
});
