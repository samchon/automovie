import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeCord } from "../../models/props/equipment/AutoMovieArchetypeCord";
import { AutoMovieArchetypeCloth } from "../../models/props/household/AutoMovieArchetypeCloth";
import { TEXTILE_INPUTS } from "./internal/TEXTILE_INPUTS";
import { archetypeFamilyCompiler as compiler } from "./internal/archetypeFamilyCompiler";
import { requireDrawnFaults } from "./internal/requireDrawnFaults";

const file = "src/executable/cases/textileMass.test.ts";

test("staff mass is independent of panel area and thickness", () => {
  for (const cloth of Object.values(TEXTILE_INPUTS.cloth)) {
    for (const thickness of [cloth.thickness, 2 * cloth.thickness]) {
      const declaration = AutoMovieArchetypeCloth.create({
        ...cloth, id: "specimen", thickness, location: { file, line: 15, column: 27 },
      });
      const { model } = requireArchetypeFixture(compiler.model.compile(declaration));
      const panel = cloth.width * cloth.length * cloth.arealMass;
      assert.ok(Math.abs(model.masses.panel! - panel) < 1e-9);
      const staff = cloth.model === "flag" ? cloth.staffMass : 0;
      assert.equal(model.masses.staff, staff || undefined);
      assert.ok(Math.abs(model.properties!.mass - panel - staff) < 1e-9);
    }
  }
});

test("reporting a covered grip leaves both unstrained cord measurements usable", () => {
  const flag = TEXTILE_INPUTS.cloth.flag;
  for (const staffLength of [flag.width, flag.width / 2]) {
    const result = compiler.model.compile(AutoMovieArchetypeCloth.create({
      ...flag, staffLength, location: { file, line: 31, column: 43 },
    }));
    const faults = requireDrawnFaults(result);
    assert.ok(faults.some(({ segments }) => segments.includes("staffLength")));
  }
  for (const cord of Object.values(TEXTILE_INPUTS.cord)) {
    const declaration = AutoMovieArchetypeCord.create({
      ...cord, location: { file, line: 38, column: 25 },
    });
    const { model } = requireArchetypeFixture(compiler.model.compile(declaration));
    assert.ok(Math.abs(model.masses.line! - cord.linearMass * cord.length) < 1e-9);
  }
});
