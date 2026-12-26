import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { EQUID_INPUTS } from "../../../executable/cases/internal/EQUID_INPUTS";
import { assertArchetypeDetail } from "../../../internal/test/archetypes/assertArchetypeDetail";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeEquid } from "./AutoMovieArchetypeEquid";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("a saddled equid keeps its rein and stirrup frames as the head turns", () => {
  const params = { ...EQUID_INPUTS.horse, tack: EQUID_INPUTS.equipment.saddle };
  assertArchetypeDetail(
    AutoMovieArchetypeEquid.equid("equid", { ...params, detail: "low" }, 17),
    AutoMovieArchetypeEquid.equid("equid", { ...params, detail: "high" }, 17),
    [{ head: [-30, 0, 0], leftStirrupSwing: [35] }, { head: [15, 0, 0], rightStirrupSwing: [35] }],
  );
});

// As in MuJoCo, an explicit mass factor of one keeps mass fixed when lengths double.
test("changes body size independently of its measured mass", () => {
  const { horse } = EQUID_INPUTS;
  for (const scale of [1, 2]) {
    const declaration = AutoMovieArchetypeEquid.equid("equid", {
      ...horse, id: "individual",
      withersHeight: horse.withersHeight * scale, girth: horse.girth * scale,
    });
    const { model } = requireArchetypeFixture(compiler.model.compile(declaration));
    assert.equal(model.id, "individual");
    assert.equal(model.archetype, "equid");
    assert.ok(Math.abs(model.properties!.mass - horse.mass) <= 1e-9);
    assert.ok(Math.abs(model.dimensions.girth! - horse.girth * scale) <= 1e-9);
  }
});

test("reports independent missing physical measurements together", () => {
  const result = compiler.model.compile(AutoMovieArchetypeEquid.equid("equid", {
    ...EQUID_INPUTS.horse, withersHeight: 0, girth: 0, mass: 0,
  }));
  const faults = requireDrawnFaults(result);
  for (const field of ["withersHeight", "girth", "mass"])
    assert.ok(faults.some(({ segments }) => segments.includes(field)), field);
});

test("only the measured mare supplies a nursing site below the barrel", () => {
  const bare = requireArchetypeFixture(compiler.model.compile(
    AutoMovieArchetypeEquid.equid("horse", EQUID_INPUTS.horse),
  ));
  assert.ok(!bare.model.affordances.some(({ id }) => id === "udder"));
  const mare = requireArchetypeFixture(compiler.model.compile(
    AutoMovieArchetypeEquid.equid("horse", EQUID_INPUTS.mare),
  ));
  const udder = mare.model.affordances.find(({ id }) => id === "udder");
  assert.ok(udder);
  const reader = requireArchetypeFixture(compiler.model.prepare(mare, {
    tables: ["extent"], sites: [],
  }));
  const trunk = requireArchetypeFixture(reader.read({
    type: "extent", state: {}, parts: ["trunk"], along: { x: 0, y: 1, z: 0 },
  }));
  assert.ok(Math.abs(trunk.min - udder.frame.translation.y - EQUID_INPUTS.mare.udder.drop) <= 1e-9);
});
