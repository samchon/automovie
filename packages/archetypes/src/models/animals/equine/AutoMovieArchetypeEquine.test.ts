import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { EQUID_INPUTS } from "../../../executable/cases/internal/EQUID_INPUTS";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeEquine } from "./AutoMovieArchetypeEquine";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

// MuJoCo da8449a12f4c, src/user/user_objects.cc:1746–1750 and
// test/user/user_model_test.cc:3528–3548 (FrameScaleTest.MassScale).
// An explicit mass factor of one keeps mass fixed when lengths double.
test("changes body size independently of its measured mass", () => {
  const { horse } = EQUID_INPUTS;
  for (const scale of [1, 2]) {
    const declaration = AutoMovieArchetypeEquine.equid("equid", {
      ...horse, id: "individual",
      withersHeight: horse.withersHeight * scale, girth: horse.girth * scale,
    });
    const { model } = requireArchetypeFixture(compiler.model.compile(declaration));
    assert.equal(model.id, "individual");
    assert.equal(model.archetype, "equid");
    assert.ok(Math.abs(model.properties!.mass - 640) <= 1e-9);
    assert.ok(Math.abs(model.dimensions.girth! - 2.04 * scale) <= 1e-9);
  }
});

test("reports independent missing physical measurements together", () => {
  const result = compiler.model.compile(AutoMovieArchetypeEquine.equid("equid", {
    ...EQUID_INPUTS.horse, withersHeight: 0, girth: 0, mass: 0,
  }));
  const faults = requireDrawnFaults(result);
  for (const field of ["withersHeight", "girth", "mass"])
    assert.ok(faults.some(({ segments }) => segments.includes(field)), field);
});

test("only the measured mare supplies a nursing site below the barrel", () => {
  const bare = requireArchetypeFixture(compiler.model.compile(
    AutoMovieArchetypeEquine.equid("horse", EQUID_INPUTS.horse),
  ));
  assert.ok(!bare.model.affordances.some(({ id }) => id === "udder"));
  const mare = requireArchetypeFixture(compiler.model.compile(
    AutoMovieArchetypeEquine.equid("horse", EQUID_INPUTS.mare),
  ));
  const udder = mare.model.affordances.find(({ id }) => id === "udder");
  assert.ok(udder);
  const reader = requireArchetypeFixture(compiler.model.prepare(mare, {
    tables: ["extent"], sites: [],
  }));
  const trunk = requireArchetypeFixture(reader.read({
    type: "extent", state: {}, parts: ["trunk"], along: { x: 0, y: 1, z: 0 },
  }));
  assert.ok(Math.abs(trunk.min - udder.frame.translation.y - 0.15) <= 1e-9);
});
