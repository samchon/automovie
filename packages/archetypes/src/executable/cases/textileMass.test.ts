import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeCord } from "../../models/props/equipment/AutoMovieArchetypeCord";
import { AutoMovieArchetypeCloth } from "../../models/props/household/AutoMovieArchetypeCloth";
import { TEXTILE_INPUTS } from "./internal/TEXTILE_INPUTS";
import { archetypeFamilyCompiler } from "./internal/archetypeFamilyCompiler";
import { requireDrawnFaults } from "./internal/requireDrawnFaults";

test("staff mass is independent of panel area and thickness", () => {
  for (const cloth of Object.values(TEXTILE_INPUTS.cloth)) {
    for (const thickness of [cloth.thickness, 2 * cloth.thickness]) {
      const declaration = AutoMovieArchetypeCloth.create({
        ...cloth, id: "specimen", thickness,
      });
      const { model } = requireArchetypeFixture(archetypeFamilyCompiler.model.compile(declaration));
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
    const result = archetypeFamilyCompiler.model.compile(AutoMovieArchetypeCloth.create({
      ...flag, staffLength,
    }));
    const faults = requireDrawnFaults(result);
    assert.ok(faults.some(({ segments }) => segments.includes("staffLength")));
  }
  for (const cord of Object.values(TEXTILE_INPUTS.cord)) {
    const declaration = AutoMovieArchetypeCord.create({
      ...cord,
    });
    const { model } = requireArchetypeFixture(archetypeFamilyCompiler.model.compile(declaration));
    assert.ok(Math.abs(model.masses.line! - cord.linearMass * cord.length) < 1e-9);
  }
});

test("a cord yields as a loose limp cord only when matter is stated", () => {
  const rope = TEXTILE_INPUTS.cord.rope;
  const stiff = requireArchetypeFixture(
    archetypeFamilyCompiler.model.compile(AutoMovieArchetypeCord.create({ ...rope })),
  );
  assert.deepEqual(
    requireArchetypeFixture(archetypeFamilyCompiler.model.product(stiff, { type: "yields" })),
    {},
  );
  const matter = {
    stretch: null,
    bend: 0.002,
    twist: 0.001,
    damping: 0.5,
    source: "Authored for this test.",
  } as const;
  const limp = requireArchetypeFixture(
    archetypeFamilyCompiler.model.compile(AutoMovieArchetypeCord.create({ ...rope, matter })),
  );
  const yields = requireArchetypeFixture(
    archetypeFamilyCompiler.model.product(limp, { type: "yields" }),
  );
  assert.ok(yields.line && yields.line.type === "cord");
  assert.deepEqual(yields.line.held, []);
});
