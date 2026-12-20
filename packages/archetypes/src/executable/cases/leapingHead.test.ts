import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeHorse } from "../../models/animals/equine/AutoMovieArchetypeHorse";
import { EQUID_INPUTS } from "./internal/EQUID_INPUTS";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("the leaping head turns down toward the rider's near leg", () => {
  const horse = requireArchetypeFixture(compiler.model.compile(
    AutoMovieArchetypeHorse.create({ ...EQUID_INPUTS.horse, ...EQUID_INPUTS.equipment.sidesaddle }, 1),
  ));
  const head = horse.model.affordances.find(({ id }) => id === "leapingHead");
  assert.ok(head);
  assert.equal(head.kind, "bar");
  assert.ok(Math.abs(head.aperture! - 0.04) <= 1e-9);
  assert.ok(head.length! > 0.1 && head.length! < 0.15);
  assert.ok(head.frame.translation.x > 0);
  const reader = requireArchetypeFixture(compiler.model.prepare(horse, {
    tables: ["direction"], sites: ["leapingHead"],
  }));
  const { unit } = requireArchetypeFixture(reader.read({
    type: "direction", state: {}, from: { site: "leapingHead", axis: "y" },
  }));
  assert.ok(unit.y < -0.8, `faces ${unit.y} upward`);
});
