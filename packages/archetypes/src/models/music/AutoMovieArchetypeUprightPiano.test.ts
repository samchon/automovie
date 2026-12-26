import { archetypeFamilyCompiler as compiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { INSTRUMENT_INPUTS } from "../../executable/cases/internal/INSTRUMENT_INPUTS";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { assertArchetypeDetail } from "../../internal/test/archetypes/assertArchetypeDetail";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeUprightPiano } from "./AutoMovieArchetypeUprightPiano";

/** Whether the key, numbered 1 from the bottom A, is a black one. */
const black = (key: number): boolean =>
  [1, 3, 6, 8, 10].includes((key + 8) % 12);

describe("AutoMovieArchetypeUprightPiano", (): void => {
  it("lays 88 keys from the bass at -X, the white ones a seventh of an octave apart and each black one between its neighbours", (): void => {
    for (const octave of [0.165, 0.164])
      for (const seed of [1, 2]) {
        const made = compiler.model.compile(AutoMovieArchetypeUprightPiano.create({
          ...INSTRUMENT_INPUTS.uprightPiano, octave },
          seed,
        ));
        assert.ok(made.success, `octave ${octave} seed ${seed}`);
        const piano = made.value.model;
        const span = piano.dimensions.octave;
        assert.ok(span !== undefined, "the piano publishes its octave span");
        const step = span / 7;
        const at = (key: number) =>
          piano.affordances.find(({ id }) => id === `key${key}`)!.frame.translation;
        const keys = Array.from({ length: 88 }, (_, key) => key + 1);
        const whites = keys.filter((key) => !black(key));
        assert.equal(whites.length, 52);
        assert.equal(keys.length - whites.length, 36);
        for (let i = 1; i < whites.length; ++i)
          assert.ok(
            Math.abs(at(whites[i]!).x - at(whites[i - 1]!).x - step) < 1e-9,
            `white ${whites[i]} a step from ${whites[i - 1]}`,
          );
        for (const key of keys.filter(black)) {
          assert.ok(
            Math.abs(
              at(key).x - (at(key - 1).x + at(key + 1).x) / 2,
            ) < 1e-9,
            `black ${key} between ${key - 1} and ${key + 1}`,
          );
          assert.ok(at(key).y > at(key - 1).y, `black ${key} above its white`);
          assert.ok(at(key).z < at(key - 1).z, `black ${key} nearer the case`);
        }
        assert.ok(at(1).x < at(88).x, "the bass is at -X");
      }
  });

  it("lays as many keys as its author states from the pitch they start at, between as many pedals", (): void => {
    const made = compiler.model.compile(AutoMovieArchetypeUprightPiano.create({
      ...INSTRUMENT_INPUTS.uprightPiano,
      build: { keys: 13, lowest: 36, pedals: 3 },
    }, 1));
    assert.ok(made.success);
    const { affordances, dimensions } = made.value.model;
    const at = (id: string) => {
      const site = affordances.find((one) => one.id === id);
      assert.ok(site !== undefined, id);
      return site.frame.translation;
    };
    const steps = Array.from({ length: 13 }, (_, key) =>
      Math.round(((at(`key${key + 1}`).x - at("key1").x) / dimensions.octave!) * 14),
    );
    // Half steps of the white keys over one octave from C to C.
    assert.deepEqual(steps, [0, 1, 2, 3, 4, 6, 7, 8, 9, 10, 11, 12, 14]);
    assert.equal(affordances.some(({ id }) => id === "key14"), false);
    assert.ok(at("softPedal").x < at("middlePedal").x);
    assert.ok(at("middlePedal").x < at("damperPedal").x);
  });
});

for (const [width, depth, seed] of [
  [1.53, 0.61, 7],
  [1.62, 0.67, 11],
] as const)
  it(`moulded lids open to their stops over the keyboard (${width})`, () => {
    const params = { ...INSTRUMENT_INPUTS.uprightPiano, width, depth } as const;
    const low = AutoMovieArchetypeUprightPiano.create({ ...params, detail: "low" }, seed);
    assert.deepEqual(low, AutoMovieArchetypeUprightPiano.create(params, seed));
    const high = AutoMovieArchetypeUprightPiano.create({ ...params, detail: "high" }, seed);
    assertArchetypeDetail(low, high, [{ lid: [45], topLid: [45] }, { lid: [90], topLid: [90] }, { key1: [0.01], key88: [0.005] }]);
    const { dimensions, parts } = prepareArchetype(high).model;
    const geometry = parts.find(({ id }) => id === "top-lid")!.geometry;
    assert.ok(geometry.type === "mesh");
    const values = Array.from(geometry.mesh.positions).filter((_, i) => i % 3 === 0);
    const span: number = Math.max(...values) - Math.min(...values);
    assert.ok(Math.abs(span - (dimensions.width!)) <= 1e-12);
  });
