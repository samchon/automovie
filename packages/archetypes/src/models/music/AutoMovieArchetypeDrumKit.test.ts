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

  test("reports a pedal whose toe reaches the floor", (): void => {
    assert.ok(!compiles({ pedalHeight: 0.06 }));
  });

  test("reports a floor tom that reaches the bass drum", (): void => {
    assert.ok(!compiles({ floorTomSide: 0.3, floorTomBack: 0.1 }));
  });
});
