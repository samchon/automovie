import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { AutoMovieArchetypeUprightPiano } from "./AutoMovieArchetypeUprightPiano";

/** A key is black on the A-numbered keyboard when A, B, C... make it so. */
const black = (key: number): boolean =>
  [1, 3, 6, 8, 10].includes((key + 8) % 12);

describe("AutoMovieArchetypeUprightPiano", (): void => {
  it("lays 88 keys from the bass at -X, the white ones a seventh of an octave apart and each black one between its neighbours", (): void => {
    for (const octave of [undefined, 0.164])
      for (const seed of [1, 2]) {
        const made = AutoMovieArchetypeUprightPiano.create(
          octave === undefined ? {} : { octave },
          seed,
        );
        assert.ok(made.success, `octave ${octave} seed ${seed}`);
        const piano = made.value;
        const span = piano.dimensions.octave;
        assert.ok(span !== undefined, "the piano publishes its octave span");
        const step = span / 7;
        const at = (key: number) =>
          piano.affordance(`key${key}`).frame.translation;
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
