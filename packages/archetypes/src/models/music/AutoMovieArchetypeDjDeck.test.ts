import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypeDjDeck } from "./AutoMovieArchetypeDjDeck";

const compiles = (
  changes: Partial<Record<AutoMovieArchetypeDjDeck.Dimension, number>> = {},
): boolean =>
  compiler.model.compile(
    AutoMovieArchetypeDjDeck.create({
      location: {
        file: "src/models/music/AutoMovieArchetypeDjDeck.test.ts",
        line: 11,
        column: 5,
      },
      ...AutoMovieArchetypeDjDeck.REFERENCE,
      ...changes,
    }),
  ).success;

describe("AutoMovieArchetypeDjDeck", (): void => {
  test("builds the console from its reference layout", (): void => {
    assert.ok(compiles());
  });

  test("reports platters wider than the console", (): void => {
    assert.ok(!compiles({ platterDiameter: 0.6 }));
  });

  test("reports faders that run into the knobs", (): void => {
    assert.ok(!compiles({ faderTravel: 0.15 }));
  });
});
