import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeHorse } from "../../models/animals/equine/AutoMovieArchetypeHorse";
import { EQUID_INPUTS } from "./internal/EQUID_INPUTS";
import { AutoMovieArchetypeEquinePackLoad } from "../../models/animals/equine/AutoMovieArchetypeEquinePackLoad";
import { requireDrawnFaults } from "./internal/requireDrawnFaults";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

const pad = EQUID_INPUTS.equipment.pack;
const load = {
  location: { file: "src/executable/cases/packLoad.test.ts", line: 14, column: 14 },
  id: "load", length: pad.along, height: pad.across / 2, thickness: 0.2, mass: 30,
};
const sides = ["leftLoad", "rightLoad"] as const;

test("each loaded box fits the compiled pad and rests on its inner face", () => {
  const horse = requireArchetypeFixture(compiler.model.compile(
    AutoMovieArchetypeHorse.create({ ...EQUID_INPUTS.horse, ...pad }, 77),
  ));
  const { models } = AutoMovieArchetypeEquinePackLoad.prepare(pad, load);
  for (const side of sides) {
    const site = horse.model.affordances.find(({ id }) => id === side);
    assert.ok(site);
    const box = requireArchetypeFixture(compiler.model.compile(models[side]));
    const reader = requireArchetypeFixture(compiler.model.prepare(box, {
      tables: ["extent"], sites: [],
    }));
    for (const [axis, expected] of [["x", load.length], ["y", load.thickness], ["z", load.height]] as const) {
      const { min, max } = requireArchetypeFixture(reader.read({
        type: "extent", state: {}, parts: null, along: { x: 0, y: 0, z: 0, [axis]: 1 },
      }));
      assert.ok(Math.abs(max - min - expected) <= 1e-9, axis);
      if (axis === "y") assert.ok(Math.abs(min) <= 1e-9, side);
      else assert.ok(Math.abs(max - min - (axis === "x" ? site.width! : site.depth!)) <= 1e-9, side);
    }
    assert.ok(Math.abs(box.model.properties!.mass - 30) <= 1e-9, side);
  }
});

for (const [axis, value] of [
  ["length", 0], ["height", -1], ["thickness", 0], ["mass", 0],
  ["length", load.length + 0.001], ["height", load.height + 0.001],
] as const)
  test(`reports pack load ${axis} of ${value}`, () => {
    const { models } = AutoMovieArchetypeEquinePackLoad.prepare(pad, { ...load, [axis]: value });
    const result = compiler.model.compile(models.leftLoad);
    const faults = requireDrawnFaults(result);
    assert.ok(faults.some(({ segments }) => segments.includes(axis)), axis);
  });

test("the compiler binds neither load site to a riding saddle", () => {
  const horse = requireArchetypeFixture(compiler.model.compile(
    AutoMovieArchetypeHorse.create({ ...EQUID_INPUTS.horse, ...EQUID_INPUTS.equipment.saddle }, 77),
  ));
  for (const site of sides) {
    const result = compiler.model.prepare(horse, { tables: ["site"], sites: [site] });
    assert.ok(!result.success);
    assert.ok(result.errors.some(({ reason }) => reason.includes(site)));
  }
});
