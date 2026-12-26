import type { IAutoMovieVector3 } from "@automovie/interface";

import { archetypeFamilyCompiler as compiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { INSTRUMENT_INPUTS } from "../../executable/cases/internal/INSTRUMENT_INPUTS";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { assertDetailNear } from "../../internal/test/archetypes/assertDetailNear";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeUprightPiano } from "./AutoMovieArchetypeUprightPiano";

/** Whether the key, numbered 1 from the bottom A, is a black one. */
const black = (key: number): boolean =>
  [1, 3, 6, 8, 10].includes((key + 8) % 12);

describe("AutoMovieArchetypeUprightPiano", (): void => {
  it("lays 88 keys from the bass at -X, the white ones a seventh of an octave apart and each black one between its neighbours", (): void => {
    const made = compiler.model.compile(
      AutoMovieArchetypeUprightPiano.create({ ...INSTRUMENT_INPUTS.uprightPiano, octave: 0.164 }, 1),
    );
    assert.ok(made.success);
    const step = 0.164 / 7;
    const at = (key: number) =>
      made.value.model.affordances.find(({ id }) => id === `key${key}`)!.frame.translation;
    const keys = Array.from({ length: 88 }, (_, key) => key + 1);
    const whites = keys.filter((key) => !black(key));
    for (let i = 1; i < whites.length; ++i)
      assert.ok(
        Math.abs(at(whites[i]!).x - at(whites[i - 1]!).x - step) < 1e-9,
        `white ${whites[i]} a step from ${whites[i - 1]}`,
      );
    for (const key of keys.filter(black)) {
      assert.ok(
        Math.abs(at(key).x - (at(key - 1).x + at(key + 1).x) / 2) < 1e-9,
        `black ${key} between ${key - 1} and ${key + 1}`,
      );
      assert.ok(at(key).y > at(key - 1).y, `black ${key} above its white`);
      assert.ok(at(key).z < at(key - 1).z, `black ${key} nearer the case`);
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

it("moulds the case, the keys and the pedals near their cells as the lids open and a key goes down", () => {
  /** A pedal is round at its front. */
  const tongue = ({ x, y, z }: IAutoMovieVector3) => [-y, y].flatMap((up) => [-1, 1].flatMap((side) =>
    ([[0.8, -1], [1, 0.5], [0.93, 0.8], [0.6, 0.95], [0, 1]] as const).map(([across, along]) =>
      [side * across * x, up, along * z] as const)));
  assertDetailNear(
    (options: AutoMovieArchetypeDetail.IOptions) => AutoMovieArchetypeUprightPiano.create(
      { ...INSTRUMENT_INPUTS.uprightPiano, width: 1.53, depth: 0.61, build: { keys: 13, lowest: 36 }, ...options }, 7),
    [
      "top-lid", "fallboard", "upper-panel", "side-left", "side-right", "cheek-left", "cheek-right",
      "key-block-left", "key-block-right", "whiteKeyLeft", "whiteKeyRight", "whiteKeyBoth", "whiteKeyWhole",
      "blackKey", "soft-pedal-neck", "soft-pedal-plate", "damper-pedal-neck", "damper-pedal-plate",
    ], 0.004, [{ lid: [90], topLid: [90], key1: [0.01] }],
    { "soft-pedal-plate": tongue, "damper-pedal-plate": tongue },
  );
});
