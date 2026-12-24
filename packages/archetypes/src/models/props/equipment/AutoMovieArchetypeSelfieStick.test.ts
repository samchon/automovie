import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypeSelfieStick } from "./AutoMovieArchetypeSelfieStick";

const compiles = (
  dimensions: Partial<Record<AutoMovieArchetypeSelfieStick.Dimension, number>>,
): boolean =>
  compiler.model.compile(
    AutoMovieArchetypeSelfieStick.create({
      location: {
        file: "src/models/props/equipment/AutoMovieArchetypeSelfieStick.test.ts",
        line: 11,
        column: 5,
      },
      ...AutoMovieArchetypeSelfieStick.REFERENCE,
      ...dimensions,
    }),
  ).success;

describe("AutoMovieArchetypeSelfieStick", (): void => {
  test("builds the reference stick", (): void => {
    assert.ok(compiles({}));
  });

  test("reports a draw longer than its tubes together", (): void => {
    assert.ok(
      !compiles({
        extension: AutoMovieArchetypeSelfieStick.REFERENCE.sectionLength * 6,
      }),
    );
  });
});
