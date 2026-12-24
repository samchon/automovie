import assert from "node:assert/strict";
import { test } from "vitest";

import { WRIST_INPUTS } from "../../../executable/cases/internal/WRIST_INPUTS";
import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { prepareStationery, stationerySite } from "../../../internal/test/archetypes/prepareStationery";
import { AutoMovieArchetypeHandcuffs } from "./AutoMovieArchetypeHandcuffs";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

test("both pairs keep the lock spacing, grip and two wrist sockets at their own closure", () => {
  for (const [id, chain, mass] of [["700C", 0.048, 0.283], ["700C-6X", 0.1397, 0.298]] as const) {
    const specimen = WRIST_INPUTS[id];
    const { reader, model } = prepareStationery(AutoMovieArchetypeHandcuffs.create({ location: { file: "src/models/props/equipment/AutoMovieArchetypeHandcuffs.test.ts", line: 13, column: 49 },  ...specimen }));
    const left = archetypeExtent(reader, "x", ["wornBox"]);
    const right = archetypeExtent(reader, "x", ["linkedBox"]);
    assert.ok(Math.abs(right.low - left.high - chain) <= 1e-12);
    assert.ok(Math.abs(stationerySite(model, "hold").length! - chain) <= 1e-12);
    assert.ok(Math.abs(model.properties!.mass - mass) <= 1e-12);
    assert.ok(Math.abs(archetypeExtent(reader, "x").size - model.dimensions.length!) <= 1e-12);
    const a = stationerySite(model, "wear").frame.translation;
    const b = stationerySite(model, "linkedWear").frame.translation;
    assert.ok(a.x < 0 && Math.abs(a.x + b.x) <= 1e-12);
    assert.equal(a.z, b.z);
    assert.ok(Math.abs(a.z * 2 * Math.PI + specimen.perimeter) <= 1e-12);
  }
});

test("the short chain needs a measurement and cannot exceed the complete span", () => {
  const { chain: _, ...hardware } = WRIST_INPUTS["700C"];
  const missing = compiler.model.compile(AutoMovieArchetypeHandcuffs.create({ location: { file: "src/models/props/equipment/AutoMovieArchetypeHandcuffs.test.ts", line: 30, column: 42 },  ...hardware }));
  assert.ok(requireDrawnFaults(missing).some(({ segments }) => segments.includes("chain")));
  const tooLong = compiler.model.compile(AutoMovieArchetypeHandcuffs.create({ location: { file: "src/models/props/equipment/AutoMovieArchetypeHandcuffs.test.ts", line: 32, column: 42 },  ...hardware, chain: 0.2 }));
  requireDrawnFaults(tooLong);
});
