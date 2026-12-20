import { archetypeFamilyCompiler as compiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { INSTRUMENT_INPUTS } from "../../executable/cases/internal/INSTRUMENT_INPUTS";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { AutoMovieArchetypeUprightPiano } from "./AutoMovieArchetypeUprightPiano";

/** Whether the key, numbered 1 from the bottom A, is a black one. */
const black = (key: number): boolean =>
  [1, 3, 6, 8, 10].includes((key + 8) % 12);

describe("AutoMovieArchetypeUprightPiano", (): void => {
  it("lays 88 keys from the bass at -X, the white ones a seventh of an octave apart and each black one between its neighbours", (): void => {
    for (const octave of [0.165, 0.164])
      for (const seed of [1, 2]) {
        const made = compiler.model.compile(AutoMovieArchetypeUprightPiano.create({ location: { file: "src/models/music/AutoMovieArchetypeUprightPiano.test.ts", line: 16, column: 45 },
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
});
