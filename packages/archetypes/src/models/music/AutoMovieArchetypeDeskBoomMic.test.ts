import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypeDeskBoomMic } from "./AutoMovieArchetypeDeskBoomMic";

const compiles = (
  dimensions: Partial<Record<AutoMovieArchetypeDeskBoomMic.Dimension, number>>,
): boolean =>
  compiler.model.compile(
    AutoMovieArchetypeDeskBoomMic.create({
      location: {
        file: "src/models/music/AutoMovieArchetypeDeskBoomMic.test.ts",
        line: 11,
        column: 5,
      },
      ...AutoMovieArchetypeDeskBoomMic.REFERENCE,
      ...dimensions,
    }),
  ).success;

describe("AutoMovieArchetypeDeskBoomMic", (): void => {
  test("builds the reference arm", (): void => {
    assert.ok(compiles({}));
  });

  test("reports an arm whose end hangs below its shoulder", (): void => {
    assert.ok(
      !compiles({
        upperDrop: AutoMovieArchetypeDeskBoomMic.REFERENCE.lowerRise * 1.1,
      }),
    );
  });
});
