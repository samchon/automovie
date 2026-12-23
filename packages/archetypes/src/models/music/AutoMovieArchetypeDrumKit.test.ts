import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypeDrumKit } from "./AutoMovieArchetypeDrumKit";

const compiles = (
  changes: Partial<Record<AutoMovieArchetypeDrumKit.Dimension, number>> = {},
): boolean =>
  compiler.model.compile(
    AutoMovieArchetypeDrumKit.create({
      location: {
        file: "src/models/music/AutoMovieArchetypeDrumKit.test.ts",
        line: 11,
        column: 5,
      },
      ...AutoMovieArchetypeDrumKit.REFERENCE,
      ...changes,
    }),
  ).success;

describe("AutoMovieArchetypeDrumKit", (): void => {
  test("builds the kit from its reference layout", (): void => {
    assert.ok(compiles());
  });

  test("takes a low pedal that travels little", (): void => {
    assert.ok(compiles({ pedalHeight: 0.05, pedalTravel: 5 }));
  });
});
