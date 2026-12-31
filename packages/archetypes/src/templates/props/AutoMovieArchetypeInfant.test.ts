import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeFamilyCompiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { partYields } from "../../internal/test/parts/partYields";
import { assertPartColorChange } from "../../internal/test/parts/assertPartColorChange";
import { readObjects } from "../../internal/test/parts/readObjects";
import * as equipment from "../../models/props/equipment/AutoMovieArchetypeInfant";
import { AutoMovieArchetypeInfant } from "./AutoMovieArchetypeInfant";

test("applies the selected finish to the drawn parts at both detail levels", () =>
  assertPartColorChange((color) => AutoMovieArchetypeInfant.part({ colors: { bundle: color } })));

test("stands a swaddled infant on its seat with a hinged neck", () => {
  const part = AutoMovieArchetypeInfant.part();
  assertObjectPart(part, {
    kg: AutoMovieArchetypeInfant.REFERENCE.mass,
    size: [AutoMovieArchetypeInfant.REFERENCE.width, AutoMovieArchetypeInfant.REFERENCE.length, AutoMovieArchetypeInfant.REFERENCE.depth],
    tolerance: 2e-3,
  });
  assert.deepEqual(Object.keys(part.sites!).sort(), ["back", "head", "mouth", "nape", "seat"]);
});

test("tilts the head backward about the nape when the neck hinge opens", () =>
  readObjects({ infant: AutoMovieArchetypeInfant.part() }, ({ site }) => {
    const rest = site("infant", "head").at;
    const tilted = site("infant", "head", { neck: 45 }).at;
    assertTriple(site("infant", "seat").at, [0, 0, 0], "seat");
    assertTriple(site("infant", "seat").out, [0, -1, 0], "seat out");
    assertTriple(site("infant", "nape").out, [0, 0, -1], "nape out");
    assert.ok(tilted[2] < rest[2] - 0.02, "head falls toward -Z");
  }));

test("binds measured squeeze to bundle in Infant", () => {
  const squeeze = {
    type: "squeeze", area: 0.0002, greatest: 0.002, source: "indentation test",
    readings: [{ load: 2, depth: 0.0005 }, { load: 5, depth: 0.001 }],
  } as const;
  const part = AutoMovieArchetypeInfant.part({ squeeze });
  readObjects({ soft: part, rigid: AutoMovieArchetypeInfant.part() }, ({ site }) => {
    for (const neck of [0, 22.5, 45]) {
      const head = site("soft", "head", { neck }).at;
      assertTriple(head, site("rigid", "head", { neck }).at, "head over bundle");
      assertTriple(site("soft", "seat", { neck }).at, [0, 0, 0], "seat stays");
      assert.ok(head[1] > site("soft", "nape", { neck }).at[1]);
    }
  });
  const measured = Object.entries(partYields(part));
  assert.equal(measured.length, 1);
  for (const [name, value] of measured) {
    assert.match(name, /bundle/);
    assert.deepEqual(value, squeeze);
  }
  assert.deepEqual(Object.keys(partYields(AutoMovieArchetypeInfant.part())), []);
});

test("the measured infant keeps its squeeze law on the bundle alone", () => {
  const squeeze = {
    type: "squeeze", area: 0.0002, greatest: 0.002, source: "indentation test",
    readings: [{ load: 2, depth: 0.0005 }, { load: 5, depth: 0.001 }],
  } as const;
  const rigid = prepareArchetype(equipment.AutoMovieArchetypeInfant.create(AutoMovieArchetypeInfant.REFERENCE));
  const soft = prepareArchetype(equipment.AutoMovieArchetypeInfant.create({ ...AutoMovieArchetypeInfant.REFERENCE, squeeze }));
  readObjects({ infant: AutoMovieArchetypeInfant.part({ squeeze }) }, () => {
    assert.deepEqual(requireArchetypeFixture(archetypeFamilyCompiler.model.product(rigid.publication, { type: "yields" })), {});
    assert.deepEqual(requireArchetypeFixture(archetypeFamilyCompiler.model.product(soft.publication, { type: "yields" })), { bundle: squeeze });
    for (const neck of [0, 22.5, 45])
      assert.deepEqual(soft.site("head", { neck: [neck] }), rigid.site("head", { neck: [neck] }));
  });
});

test("keeps the back support on the bundle when the neck bends", () =>
  readObjects({
    child: AutoMovieArchetypeInfant.part({
      length: 0.55, head: 0.15, depth: 0.14, back: 0.6,
      colors: { bundle: "#a9ccee", head: "#9c684f" },
    }),
  }, ({ site }) => {
    assertTriple(site("child", "back").at, [0, 0.24, -0.07], "back");
    assertTriple(site("child", "back", { neck: 25 }).at, [0, 0.24, -0.07], "support");
    assertTriple(site("child", "nape").at, [0, 0.4, -0.07], "nape");
  }));
