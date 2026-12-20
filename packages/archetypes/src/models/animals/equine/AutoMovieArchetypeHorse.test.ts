import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { EQUID_INPUTS } from "../../../executable/cases/internal/EQUID_INPUTS";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeHorse } from "./AutoMovieArchetypeHorse";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("the stirrup contact spans its own tread edge to edge", () => {
  for (const seed of [0, 3]) {
    const horse = requireArchetypeFixture(compiler.model.compile(
      AutoMovieArchetypeHorse.create({ ...EQUID_INPUTS.horse, ...EQUID_INPUTS.equipment.saddle }, seed),
    ));
    const reader = requireArchetypeFixture(compiler.model.prepare(horse, {
      tables: ["site", "extent"], sites: ["leftStirrup", "rightStirrup"],
    }));
    for (const side of ["left", "right"]) {
      const id = `${side}Stirrup`;
      const part = `stirrup-${side}`;
      assert.equal(horse.model.affordances.find((site) => site.id === id)?.materialPart, part);
      const point = (u: number, v: number) => requireArchetypeFixture(reader.read({
        type: "site", id, state: {}, u, v,
        placement: {
          translation: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        },
      })).frame.translation;
      for (const [axis, a, b] of [
        ["x", point(0, 0.5), point(1, 0.5)],
        ["z", point(0.5, 0), point(0.5, 1)],
      ] as const) {
        const { min, max } = requireArchetypeFixture(reader.read({
          type: "extent", state: {}, parts: [part], along: { x: 0, y: 0, z: 0, [axis]: 1 },
        }));
        assert.ok(max > min);
        assert.ok(Math.abs(Math.min(a[axis], b[axis]) - min) <= 1e-9);
        assert.ok(Math.abs(Math.max(a[axis], b[axis]) - max) <= 1e-9);
      }
    }
  }
});

test("reports independent invalid body, tack and tempo inputs", () => {
  const result = compiler.model.compile(AutoMovieArchetypeHorse.create({
    ...EQUID_INPUTS.horse, ...EQUID_INPUTS.equipment.saddle,
    withersHeight: 0, stirrupDrop: 0, tempo: 10,
  }));
  assert.ok(!result.success);
  for (const field of ["withersHeight", "stirrupDrop", "tempo"])
    assert.ok(result.errors.some(({ segments }) => segments.includes(field)), field);
});
